export type ViewId = 'overview' | 'checkin' | 'journal' | 'calm' | 'careplan';

export type MoodLabel =
  | 'Heavy'
  | 'Low'
  | 'Anxious'
  | 'Steady'
  | 'Calm'
  | 'Hopeful'
  | 'Content'
  | 'Overwhelmed';

export type TimeOfDay = 'morning' | 'midday' | 'evening';

export type JournalEntryType = 'freewrite' | 'cbt_reframe' | 'gratitude' | 'compassion';

export type BreathingTechnique =
  | 'physiological_sigh'
  | '4-7-8'
  | 'box'
  | 'paced_5-5'
  | 'grounding_54321';

export const SCHEMA_LIMITS = {
  DISPLAY_NAME_MAX: 80,
  FOCUS_AREAS_MAX: 6,
  FOCUS_AREA_LEN: 48,
  MOOD_TRIGGERS_MAX: 8,
  MOOD_ACTIVITIES_MAX: 8,
  ITEM_LABEL_LEN: 48,
  MOOD_NOTE_MAX: 500,
  FEELING_WORD_MAX: 60,
  CHECKIN_TEXT_MAX: 300,
  MICRO_ACTION_MAX: 120,
  JOURNAL_TITLE_MAX: 140,
  JOURNAL_PROMPT_MAX: 240,
  JOURNAL_CONTENT_MAX: 5000,
  DISTORTION_MAX: 80,
  REFRAME_MAX: 1000,
  JOURNAL_TAGS_MAX: 6,
  JOURNAL_TAG_LEN: 40,
  SAFETY_ITEMS_MAX: 8,
  SAFETY_ITEM_LEN: 140,
  SAFETY_CONTACTS_MAX: 5,
  SAFETY_CONTACT_LEN: 120,
} as const;

export const MOOD_LABELS: MoodLabel[] = [
  'Heavy',
  'Low',
  'Anxious',
  'Overwhelmed',
  'Steady',
  'Calm',
  'Hopeful',
  'Content',
];

export const MOOD_SCORE_DESCRIPTIONS: Record<number, { label: string; summary: string }> = {
  1: { label: '1 · Very Low', summary: 'Heavy, depleted, or struggling to get through' },
  2: { label: '2 · Low', summary: 'Flat, fatigued, or carrying quiet tension' },
  3: { label: '3 · Steady', summary: 'Neutral, grounded enough for small steps' },
  4: { label: '4 · Calm', summary: 'Balanced, clear-headed, gentle ease' },
  5: { label: '5 · Bright', summary: 'Hopeful, rested, connected with yourself' },
};

export const TRIGGER_OPTIONS = [
  'Poor sleep',
  'Isolation',
  'Work stress',
  'Sensory overload',
  'Self-criticism',
  'Health worry',
  'Social fatigue',
  'Financial worry',
  'Conflict',
  'Uncertain news',
];

export const ACTIVITY_OPTIONS = [
  'Morning daylight',
  'Short walk',
  'Hydrated & ate',
  'Breathing practice',
  'Talked to someone',
  'Gentle movement',
  'Screen break',
  'Warm shower',
  'Music or reading',
  'Rested without guilt',
];

export const MICRO_ACTION_SUGGESTIONS = [
  'Drink one full glass of cool water',
  'Open a window or step outside for 3 minutes',
  'Wash your face and neck with cool water',
  'Eat one small, nourishing snack',
  'Send a brief check-in text to someone safe',
  'Stretch your shoulders and unclench your jaw',
];

export const COGNITIVE_DISTORTIONS = [
  'All-or-Nothing Thinking',
  'Catastrophizing',
  'Mind Reading',
  'Emotional Reasoning',
  'Overgeneralization',
  'Mental Filtering',
  'Should Statements',
  'Personalization',
];

export const JOURNAL_PROMPTS: Record<JournalEntryType, string[]> = {
  freewrite: [
    'What feels heaviest in your mind right now, without trying to fix it yet?',
    'If today had a pace, what would feel sustainable for the next two hours?',
    'What is one small thing your body is asking for today?',
  ],
  cbt_reframe: [
    'What automatic thought keeps repeating, and what objective evidence supports or challenges it?',
    'If a close friend said this exact thought about themselves, what balanced perspective would you offer?',
  ],
  gratitude: [
    'Name three small, ordinary moments from the past 24 hours that offered even a brief pause.',
    'Who or what made today slightly easier to carry?',
  ],
  compassion: [
    'Write a few gentle sentences acknowledging how hard you have been working just to keep going.',
    'What would you forgive yourself for putting down today?',
  ],
};

export interface UserProfile {
  userId: string;
  displayName: string;
  preferredTheme: 'daylight' | 'dusk';
  focusAreas: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MoodLog {
  id: string;
  userId: string;
  dateKey: string;
  moodScore: number;
  moodLabel: MoodLabel;
  energyLevel: number;
  anxietyLevel: number;
  sleepHours: number;
  triggers: string[];
  activities: string[];
  note: string;
  createdAtMs: number;
}

export interface DailyCheckIn {
  id: string;
  userId: string;
  dateKey: string;
  timeOfDay: TimeOfDay;
  feelingWord: string;
  anxietyLevel: number;
  smallWin: string;
  intention: string;
  microAction: string;
  microActionDone: boolean;
  createdAtMs: number;
}

export interface JournalEntry {
  id: string;
  userId: string;
  entryType: JournalEntryType;
  title: string;
  promptUsed: string;
  content: string;
  cognitiveDistortion: string;
  reframedThought: string;
  moodBefore: number;
  moodAfter: number;
  tags: string[];
  createdAtMs: number;
}

export interface BreathingSession {
  id: string;
  userId: string;
  technique: BreathingTechnique;
  durationSeconds: number;
  calmBefore: number;
  calmAfter: number;
  createdAtMs: number;
}

export interface SafetyPlan {
  userId: string;
  warningSigns: string[];
  copingStrategies: string[];
  groundingReminders: string[];
  reasonsToKeepGoing: string[];
  trustedContacts: string[];
}
