import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  generateSafeDocId,
  handleFirestoreError,
  OperationType,
  sanitizeString,
  sanitizeStringArray,
  signInWithGooglePopup,
  signOutUser,
  timestampToMs,
} from '../lib/firebase';
import {
  SCHEMA_LIMITS,
  type BreathingSession,
  type BreathingTechnique,
  type DailyCheckIn,
  type JournalEntry,
  type JournalEntryType,
  type MoodLabel,
  type MoodLog,
  type SafetyPlan,
  type TimeOfDay,
  type UserProfile,
} from '../types';

interface MoodLogInput {
  dateKey: string;
  moodScore: number;
  moodLabel: MoodLabel;
  energyLevel: number;
  anxietyLevel: number;
  sleepHours: number;
  triggers: string[];
  activities: string[];
  note: string;
}

interface CheckInInput {
  dateKey: string;
  timeOfDay: TimeOfDay;
  feelingWord: string;
  anxietyLevel: number;
  smallWin: string;
  intention: string;
  microAction: string;
  microActionDone: boolean;
}

interface JournalInput {
  entryType: JournalEntryType;
  title: string;
  promptUsed: string;
  content: string;
  cognitiveDistortion: string;
  reframedThought: string;
  moodBefore: number;
  moodAfter: number;
  tags: string[];
}

interface BreathingInput {
  technique: BreathingTechnique;
  durationSeconds: number;
  calmBefore: number;
  calmAfter: number;
}

interface SafetyPlanInput {
  warningSigns: string[];
  copingStrategies: string[];
  groundingReminders: string[];
  reasonsToKeepGoing: string[];
  trustedContacts: string[];
}

interface FirebaseContextValue {
  authReady: boolean;
  user: User | null;
  dataLoading: boolean;
  authError: string | null;
  profile: UserProfile | null;
  moodLogs: MoodLog[];
  checkIns: DailyCheckIn[];
  journalEntries: JournalEntry[];
  breathingSessions: BreathingSession[];
  safetyPlan: SafetyPlan | null;
  signIn: () => Promise<void>;
  logout: () => Promise<void>;
  updateThemePreference: (theme: 'daylight' | 'dusk') => Promise<void>;
  saveMoodLog: (input: MoodLogInput) => Promise<void>;
  deleteMoodLog: (id: string) => Promise<void>;
  saveCheckIn: (input: CheckInInput) => Promise<void>;
  toggleCheckInAction: (id: string, done: boolean) => Promise<void>;
  deleteCheckIn: (id: string) => Promise<void>;
  saveJournalEntry: (input: JournalInput, existingId?: string) => Promise<void>;
  deleteJournalEntry: (id: string) => Promise<void>;
  saveBreathingSession: (input: BreathingInput) => Promise<void>;
  saveSafetyPlan: (input: SafetyPlanInput) => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [dataLoading, setDataLoading] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [moodLogs, setMoodLogs] = useState<MoodLog[]>([]);
  const [checkIns, setCheckIns] = useState<DailyCheckIn[]>([]);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [breathingSessions, setBreathingSessions] = useState<BreathingSession[]>([]);
  const [safetyPlan, setSafetyPlan] = useState<SafetyPlan | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setMoodLogs([]);
        setCheckIns([]);
        setJournalEntries([]);
        setBreathingSessions([]);
        setSafetyPlan(null);
        setDataLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;
  const emailVerified = user?.emailVerified ?? false;

  useEffect(() => {
    if (!authReady || !uid || !emailVerified) {
      return;
    }

    setDataLoading(true);
    let cancelled = false;

    const ensureProfileAndLoadSingletons = async () => {
      const userPath = `users/${uid}`;
      try {
        const userSnap = await getDoc(doc(db, 'users', uid));
        if (!cancelled) {
          if (userSnap.exists()) {
            const d = userSnap.data();
            setProfile({
              userId: d.userId,
              displayName: d.displayName,
              preferredTheme: d.preferredTheme === 'dusk' ? 'dusk' : 'daylight',
              focusAreas: Array.isArray(d.focusAreas) ? d.focusAreas : [],
            });
          } else {
            const initialName = sanitizeString(
              auth.currentUser?.displayName || 'Friend',
              SCHEMA_LIMITS.DISPLAY_NAME_MAX,
            ) || 'Friend';
            const newProfile = {
              userId: uid,
              displayName: initialName,
              preferredTheme: 'daylight' as const,
              focusAreas: ['Daily mood steadiness', 'Calm breathing'],
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(doc(db, 'users', uid), newProfile);
            if (!cancelled) {
              setProfile({
                userId: uid,
                displayName: initialName,
                preferredTheme: 'daylight',
                focusAreas: ['Daily mood steadiness', 'Calm breathing'],
              });
            }
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, userPath);
      }

      const planPath = `safetyPlans/${uid}`;
      try {
        const planSnap = await getDoc(doc(db, 'safetyPlans', uid));
        if (!cancelled && planSnap.exists()) {
          const p = planSnap.data();
          setSafetyPlan({
            userId: p.userId,
            warningSigns: Array.isArray(p.warningSigns) ? p.warningSigns : [],
            copingStrategies: Array.isArray(p.copingStrategies) ? p.copingStrategies : [],
            groundingReminders: Array.isArray(p.groundingReminders) ? p.groundingReminders : [],
            reasonsToKeepGoing: Array.isArray(p.reasonsToKeepGoing) ? p.reasonsToKeepGoing : [],
            trustedContacts: Array.isArray(p.trustedContacts) ? p.trustedContacts : [],
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, planPath);
      }
    };

    void ensureProfileAndLoadSingletons();

    const moodQ = query(collection(db, 'moodLogs'), where('userId', '==', uid), limit(60));
    const unsubMood = onSnapshot(
      moodQ,
      (snap) => {
        const items: MoodLog[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            userId: d.userId,
            dateKey: d.dateKey,
            moodScore: d.moodScore,
            moodLabel: d.moodLabel,
            energyLevel: d.energyLevel,
            anxietyLevel: d.anxietyLevel,
            sleepHours: d.sleepHours,
            triggers: Array.isArray(d.triggers) ? d.triggers : [],
            activities: Array.isArray(d.activities) ? d.activities : [],
            note: d.note || '',
            createdAtMs: timestampToMs(d.createdAt),
          };
        });
        items.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setMoodLogs(items);
        setDataLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'moodLogs');
      },
    );

    const checkInQ = query(collection(db, 'checkIns'), where('userId', '==', uid), limit(60));
    const unsubCheckIn = onSnapshot(
      checkInQ,
      (snap) => {
        const items: DailyCheckIn[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            userId: d.userId,
            dateKey: d.dateKey,
            timeOfDay: d.timeOfDay,
            feelingWord: d.feelingWord,
            anxietyLevel: d.anxietyLevel,
            smallWin: d.smallWin || '',
            intention: d.intention || '',
            microAction: d.microAction || '',
            microActionDone: Boolean(d.microActionDone),
            createdAtMs: timestampToMs(d.createdAt),
          };
        });
        items.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCheckIns(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'checkIns');
      },
    );

    const journalQ = query(collection(db, 'journalEntries'), where('userId', '==', uid), limit(60));
    const unsubJournal = onSnapshot(
      journalQ,
      (snap) => {
        const items: JournalEntry[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            userId: d.userId,
            entryType: d.entryType,
            title: d.title,
            promptUsed: d.promptUsed || '',
            content: d.content,
            cognitiveDistortion: d.cognitiveDistortion || '',
            reframedThought: d.reframedThought || '',
            moodBefore: d.moodBefore,
            moodAfter: d.moodAfter,
            tags: Array.isArray(d.tags) ? d.tags : [],
            createdAtMs: timestampToMs(d.createdAt),
          };
        });
        items.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setJournalEntries(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'journalEntries');
      },
    );

    const breathingQ = query(
      collection(db, 'breathingSessions'),
      where('userId', '==', uid),
      limit(60),
    );
    const unsubBreathing = onSnapshot(
      breathingQ,
      (snap) => {
        const items: BreathingSession[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            userId: d.userId,
            technique: d.technique,
            durationSeconds: d.durationSeconds,
            calmBefore: d.calmBefore,
            calmAfter: d.calmAfter,
            createdAtMs: timestampToMs(d.createdAt),
          };
        });
        items.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setBreathingSessions(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'breathingSessions');
      },
    );

    return () => {
      cancelled = true;
      unsubMood();
      unsubCheckIn();
      unsubJournal();
      unsubBreathing();
    };
  }, [authReady, uid, emailVerified]);

  const signIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete sign-in.';
      setAuthError(msg);
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOutUser();
  }, []);

  const updateThemePreference = useCallback(
    async (preferredTheme: 'daylight' | 'dusk') => {
      if (!uid || !emailVerified) return;
      const path = `users/${uid}`;
      try {
        await updateDoc(doc(db, 'users', uid), {
          preferredTheme,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) => (prev ? { ...prev, preferredTheme } : prev));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [uid, emailVerified],
  );

  const saveMoodLog = useCallback(
    async (input: MoodLogInput) => {
      if (!uid || !emailVerified) return;
      const id = generateSafeDocId('mood');
      const path = `moodLogs/${id}`;
      try {
        await setDoc(doc(db, 'moodLogs', id), {
          userId: uid,
          dateKey: sanitizeString(input.dateKey, 10),
          moodScore: Math.min(5, Math.max(1, Math.round(input.moodScore))),
          moodLabel: input.moodLabel,
          energyLevel: Math.min(5, Math.max(1, Math.round(input.energyLevel))),
          anxietyLevel: Math.min(10, Math.max(0, Math.round(input.anxietyLevel))),
          sleepHours: Math.min(24, Math.max(0, Number(input.sleepHours.toFixed(1)))),
          triggers: sanitizeStringArray(
            input.triggers,
            SCHEMA_LIMITS.MOOD_TRIGGERS_MAX,
            SCHEMA_LIMITS.ITEM_LABEL_LEN,
          ),
          activities: sanitizeStringArray(
            input.activities,
            SCHEMA_LIMITS.MOOD_ACTIVITIES_MAX,
            SCHEMA_LIMITS.ITEM_LABEL_LEN,
          ),
          note: sanitizeString(input.note, SCHEMA_LIMITS.MOOD_NOTE_MAX),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [uid, emailVerified],
  );

  const deleteMoodLog = useCallback(
    async (id: string) => {
      if (!uid || !emailVerified) return;
      const path = `moodLogs/${id}`;
      try {
        await deleteDoc(doc(db, 'moodLogs', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid, emailVerified],
  );

  const saveCheckIn = useCallback(
    async (input: CheckInInput) => {
      if (!uid || !emailVerified) return;
      const id = generateSafeDocId('checkin');
      const path = `checkIns/${id}`;
      const cleanWord =
        sanitizeString(input.feelingWord, SCHEMA_LIMITS.FEELING_WORD_MAX) || 'Present';
      try {
        await setDoc(doc(db, 'checkIns', id), {
          userId: uid,
          dateKey: sanitizeString(input.dateKey, 10),
          timeOfDay: input.timeOfDay,
          feelingWord: cleanWord,
          anxietyLevel: Math.min(10, Math.max(0, Math.round(input.anxietyLevel))),
          smallWin: sanitizeString(input.smallWin, SCHEMA_LIMITS.CHECKIN_TEXT_MAX),
          intention: sanitizeString(input.intention, SCHEMA_LIMITS.CHECKIN_TEXT_MAX),
          microAction: sanitizeString(input.microAction, SCHEMA_LIMITS.MICRO_ACTION_MAX),
          microActionDone: Boolean(input.microActionDone),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [uid, emailVerified],
  );

  const toggleCheckInAction = useCallback(
    async (id: string, done: boolean) => {
      if (!uid || !emailVerified) return;
      const path = `checkIns/${id}`;
      try {
        await updateDoc(doc(db, 'checkIns', id), {
          microActionDone: done,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [uid, emailVerified],
  );

  const deleteCheckIn = useCallback(
    async (id: string) => {
      if (!uid || !emailVerified) return;
      const path = `checkIns/${id}`;
      try {
        await deleteDoc(doc(db, 'checkIns', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid, emailVerified],
  );

  const saveJournalEntry = useCallback(
    async (input: JournalInput, existingId?: string) => {
      if (!uid || !emailVerified) return;
      const cleanTitle =
        sanitizeString(input.title, SCHEMA_LIMITS.JOURNAL_TITLE_MAX) || 'Quiet Reflection';
      const cleanContent =
        sanitizeString(input.content, SCHEMA_LIMITS.JOURNAL_CONTENT_MAX) || '...';
      const payload = {
        entryType: input.entryType,
        title: cleanTitle,
        promptUsed: sanitizeString(input.promptUsed, SCHEMA_LIMITS.JOURNAL_PROMPT_MAX),
        content: cleanContent,
        cognitiveDistortion: sanitizeString(
          input.cognitiveDistortion,
          SCHEMA_LIMITS.DISTORTION_MAX,
        ),
        reframedThought: sanitizeString(input.reframedThought, SCHEMA_LIMITS.REFRAME_MAX),
        moodBefore: Math.min(5, Math.max(1, Math.round(input.moodBefore))),
        moodAfter: Math.min(5, Math.max(1, Math.round(input.moodAfter))),
        tags: sanitizeStringArray(
          input.tags,
          SCHEMA_LIMITS.JOURNAL_TAGS_MAX,
          SCHEMA_LIMITS.JOURNAL_TAG_LEN,
        ),
      };

      if (existingId) {
        const path = `journalEntries/${existingId}`;
        try {
          await updateDoc(doc(db, 'journalEntries', existingId), {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        const id = generateSafeDocId('journal');
        const path = `journalEntries/${id}`;
        try {
          await setDoc(doc(db, 'journalEntries', id), {
            userId: uid,
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
    },
    [uid, emailVerified],
  );

  const deleteJournalEntry = useCallback(
    async (id: string) => {
      if (!uid || !emailVerified) return;
      const path = `journalEntries/${id}`;
      try {
        await deleteDoc(doc(db, 'journalEntries', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid, emailVerified],
  );

  const saveBreathingSession = useCallback(
    async (input: BreathingInput) => {
      if (!uid || !emailVerified) return;
      const id = generateSafeDocId('breath');
      const path = `breathingSessions/${id}`;
      try {
        await setDoc(doc(db, 'breathingSessions', id), {
          userId: uid,
          technique: input.technique,
          durationSeconds: Math.min(3600, Math.max(5, Math.round(input.durationSeconds))),
          calmBefore: Math.min(5, Math.max(1, Math.round(input.calmBefore))),
          calmAfter: Math.min(5, Math.max(1, Math.round(input.calmAfter))),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [uid, emailVerified],
  );

  const saveSafetyPlan = useCallback(
    async (input: SafetyPlanInput) => {
      if (!uid || !emailVerified) return;
      const path = `safetyPlans/${uid}`;
      const cleaned = {
        warningSigns: sanitizeStringArray(
          input.warningSigns,
          SCHEMA_LIMITS.SAFETY_ITEMS_MAX,
          SCHEMA_LIMITS.SAFETY_ITEM_LEN,
        ),
        copingStrategies: sanitizeStringArray(
          input.copingStrategies,
          SCHEMA_LIMITS.SAFETY_ITEMS_MAX,
          SCHEMA_LIMITS.SAFETY_ITEM_LEN,
        ),
        groundingReminders: sanitizeStringArray(
          input.groundingReminders,
          SCHEMA_LIMITS.SAFETY_ITEMS_MAX,
          SCHEMA_LIMITS.SAFETY_ITEM_LEN,
        ),
        reasonsToKeepGoing: sanitizeStringArray(
          input.reasonsToKeepGoing,
          SCHEMA_LIMITS.SAFETY_ITEMS_MAX,
          SCHEMA_LIMITS.SAFETY_ITEM_LEN,
        ),
        trustedContacts: sanitizeStringArray(
          input.trustedContacts,
          SCHEMA_LIMITS.SAFETY_CONTACTS_MAX,
          SCHEMA_LIMITS.SAFETY_CONTACT_LEN,
        ),
      };

      try {
        const existingSnap = await getDoc(doc(db, 'safetyPlans', uid));
        if (existingSnap.exists()) {
          await updateDoc(doc(db, 'safetyPlans', uid), {
            ...cleaned,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'safetyPlans', uid), {
            userId: uid,
            ...cleaned,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setSafetyPlan({ userId: uid, ...cleaned });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [uid, emailVerified],
  );

  return (
    <FirebaseContext.Provider
      value={{
        authReady,
        user,
        dataLoading,
        authError,
        profile,
        moodLogs,
        checkIns,
        journalEntries,
        breathingSessions,
        safetyPlan,
        signIn,
        logout,
        updateThemePreference,
        saveMoodLog,
        deleteMoodLog,
        saveCheckIn,
        toggleCheckInAction,
        deleteCheckIn,
        saveJournalEntry,
        deleteJournalEntry,
        saveBreathingSession,
        saveSafetyPlan,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
