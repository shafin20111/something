import { useState, type FormEvent } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';
import { getTodayDateKey } from '../lib/firebase';
import {
  ACTIVITY_OPTIONS,
  MICRO_ACTION_SUGGESTIONS,
  MOOD_LABELS,
  MOOD_SCORE_DESCRIPTIONS,
  SCHEMA_LIMITS,
  TRIGGER_OPTIONS,
  type MoodLabel,
  type TimeOfDay,
} from '../types';

export function CheckInView() {
  const {
    user,
    checkIns,
    saveMoodLog,
    saveCheckIn,
    toggleCheckInAction,
    deleteCheckIn,
    signIn,
  } = useFirebase();

  const [activeTab, setActiveTab] = useState<'mood' | 'checkin'>('checkin');

  // Daily Check-in state
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'morning';
    if (hour < 17) return 'midday';
    return 'evening';
  });
  const [feelingWord, setFeelingWord] = useState('');
  const [checkInAnxiety, setCheckInAnxiety] = useState(3);
  const [smallWin, setSmallWin] = useState('');
  const [intention, setIntention] = useState('');
  const [microAction, setMicroAction] = useState(MICRO_ACTION_SUGGESTIONS[0]);
  const [savingCheckIn, setSavingCheckIn] = useState(false);
  const [checkInSavedNotice, setCheckInSavedNotice] = useState(false);

  // Mood Log state
  const [dateKey, setDateKey] = useState(getTodayDateKey());
  const [moodScore, setMoodScore] = useState(3);
  const [moodLabel, setMoodLabel] = useState<MoodLabel>('Steady');
  const [energyLevel, setEnergyLevel] = useState(3);
  const [moodAnxiety, setMoodAnxiety] = useState(3);
  const [sleepHours, setSleepHours] = useState(7);
  const [selectedTriggers, setSelectedTriggers] = useState<string[]>([]);
  const [selectedActivities, setSelectedActivities] = useState<string[]>([]);
  const [moodNote, setMoodNote] = useState('');
  const [savingMood, setSavingMood] = useState(false);
  const [moodSavedNotice, setMoodSavedNotice] = useState(false);

  const toggleItem = (
    list: string[],
    setList: (next: string[]) => void,
    item: string,
    max: number,
  ) => {
    if (list.includes(item)) {
      setList(list.filter((i) => i !== item));
    } else if (list.length < max) {
      setList([...list, item]);
    }
  };

  const handleSaveCheckIn = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingCheckIn(true);
    try {
      await saveCheckIn({
        dateKey: getTodayDateKey(),
        timeOfDay,
        feelingWord: feelingWord || 'Present',
        anxietyLevel: checkInAnxiety,
        smallWin,
        intention,
        microAction,
        microActionDone: false,
      });
      setFeelingWord('');
      setSmallWin('');
      setIntention('');
      setCheckInSavedNotice(true);
      setTimeout(() => setCheckInSavedNotice(false), 3000);
    } finally {
      setSavingCheckIn(false);
    }
  };

  const handleSaveMood = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingMood(true);
    try {
      await saveMoodLog({
        dateKey,
        moodScore,
        moodLabel,
        energyLevel,
        anxietyLevel: moodAnxiety,
        sleepHours,
        triggers: selectedTriggers,
        activities: selectedActivities,
        note: moodNote,
      });
      setMoodNote('');
      setSelectedTriggers([]);
      setSelectedActivities([]);
      setMoodSavedNotice(true);
      setTimeout(() => setMoodSavedNotice(false), 3000);
    } finally {
      setSavingMood(false);
    }
  };

  if (!user) {
    return (
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-8 max-w-2xl mx-auto text-center space-y-4">
        <h1 className="font-display text-2xl font-medium text-slate-900 dark:text-slate-100">
          Daily Check-Ins &amp; Mood Tracking
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Sign in with Google to record your morning, midday, and evening check-ins, track sleep
          and triggers, and build gentle behavioral activation momentum.
        </p>
        <button
          type="button"
          onClick={signIn}
          className="px-5 py-2.5 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors whitespace-nowrap"
        >
          Sign in with Google
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-medium text-slate-900 dark:text-slate-100">
            Daily check-in and mood log
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Notice how you are feeling without judgment, and choose one tiny step for today.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 self-start">
          <button
            type="button"
            onClick={() => setActiveTab('checkin')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'checkin'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Guided Check-In
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('mood')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'mood'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Full Mood &amp; Sleep Log
          </button>
        </div>
      </div>

      {activeTab === 'checkin' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={(e) => void handleSaveCheckIn(e)}
            className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-6 space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Time of day
              </span>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
                {(['morning', 'midday', 'evening'] as TimeOfDay[]).map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTimeOfDay(slot)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                      timeOfDay === slot
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  One word for how you feel right now
                </span>
                <input
                  type="text"
                  required
                  maxLength={SCHEMA_LIMITS.FEELING_WORD_MAX}
                  value={feelingWord}
                  onChange={(e) => setFeelingWord(e.target.value)}
                  placeholder="e.g. Foggy, tender, steady, restless"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-2 focus:outline-teal-700"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <span>Current anxiety / tension</span>
                  <span className="font-mono-tabular text-teal-700 dark:text-teal-400">
                    {checkInAnxiety} / 10
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  value={checkInAnxiety}
                  onChange={(e) => setCheckInAnxiety(Number(e.target.value))}
                  className="w-full accent-teal-700 mt-2"
                />
              </label>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                Behavioral activation — pick one gentle 5-minute action
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {MICRO_ACTION_SUGGESTIONS.map((action) => (
                  <button
                    key={action}
                    type="button"
                    onClick={() => setMicroAction(action)}
                    className={`text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors ${
                      microAction === action
                        ? 'border-teal-700 bg-teal-50/70 dark:bg-teal-950/50 text-teal-900 dark:text-teal-200 font-medium'
                        : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    {action}
                  </button>
                ))}
              </div>
              <input
                type="text"
                maxLength={SCHEMA_LIMITS.MICRO_ACTION_MAX}
                value={microAction}
                onChange={(e) => setMicroAction(e.target.value)}
                placeholder="Or write your own tiny step..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 mt-2"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  One small win or effort today (even getting out of bed counts)
                </span>
                <textarea
                  rows={3}
                  maxLength={SCHEMA_LIMITS.CHECKIN_TEXT_MAX}
                  value={smallWin}
                  onChange={(e) => setSmallWin(e.target.value)}
                  placeholder="Made tea, answered one message, showed up here..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Gentle intention for the next few hours
                </span>
                <textarea
                  rows={3}
                  maxLength={SCHEMA_LIMITS.CHECKIN_TEXT_MAX}
                  value={intention}
                  onChange={(e) => setIntention(e.target.value)}
                  placeholder="Move slowly and take breaks without guilt..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
              </label>
            </div>

            <div className="flex items-center justify-between gap-4 pt-2">
              <span className="text-xs text-teal-700 dark:text-teal-400 font-medium">
                {checkInSavedNotice ? 'Check-in saved quietly.' : ''}
              </span>
              <button
                type="submit"
                disabled={savingCheckIn}
                className="px-5 py-2.5 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                {savingCheckIn ? 'Saving...' : 'Save Check-In'}
              </button>
            </div>
          </form>

          {/* Recent Check-Ins & Micro-step Completion */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-6 space-y-4">
            <h2 className="font-display text-xl font-medium text-slate-900 dark:text-slate-100">
              Recent check-ins
            </h2>

            {checkIns.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Your morning, midday, and evening check-ins will appear here so you can check off
                your gentle micro-step.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {checkIns.slice(0, 8).map((item) => (
                  <div key={item.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono-tabular">{item.dateKey}</span>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">{item.timeOfDay}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">Anxiety {item.anxietyLevel}/10</span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                          Feeling {item.feelingWord}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void deleteCheckIn(item.id)}
                        aria-label="Delete check-in"
                        className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {item.microAction && (
                      <button
                        type="button"
                        onClick={() => void toggleCheckInAction(item.id, !item.microActionDone)}
                        className={`w-full flex items-center gap-2.5 text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                          item.microActionDone
                            ? 'border-teal-200 dark:border-teal-900 bg-teal-50/70 dark:bg-teal-950/40 text-teal-900 dark:text-teal-200'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                            item.microActionDone
                              ? 'bg-teal-700 border-teal-700 text-white'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {item.microActionDone && <Check className="w-3 h-3" />}
                        </span>
                        <span className={item.microActionDone ? 'line-through opacity-80' : ''}>
                          {item.microAction}
                        </span>
                      </button>
                    )}

                    {item.smallWin && (
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Win: {item.smallWin}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <form
          onSubmit={(e) => void handleSaveMood(e)}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-6 space-y-6 max-w-4xl"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Date</span>
              <input
                type="date"
                required
                value={dateKey}
                onChange={(e) => setDateKey(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 font-mono-tabular"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Sleep last night</span>
                <span className="font-mono-tabular text-teal-700 dark:text-teal-400">
                  {sleepHours} hours
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={14}
                step={0.5}
                value={sleepHours}
                onChange={(e) => setSleepHours(Number(e.target.value))}
                className="w-full accent-teal-700 mt-2"
              />
            </label>
          </div>

          <div className="space-y-2.5">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
              Overall mood rating (1–5)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
              {[1, 2, 3, 4, 5].map((score) => (
                <button
                  key={score}
                  type="button"
                  onClick={() => setMoodScore(score)}
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    moodScore === score
                      ? 'border-teal-700 bg-teal-50/70 dark:bg-teal-950/50 text-teal-900 dark:text-teal-100'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="text-xs font-semibold font-mono-tabular">
                    {MOOD_SCORE_DESCRIPTIONS[score].label}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                    {MOOD_SCORE_DESCRIPTIONS[score].summary}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
              Primary mood quality
            </span>
            <div className="flex flex-wrap gap-2">
              {MOOD_LABELS.map((lbl) => (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => setMoodLabel(lbl)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    moodLabel === lbl
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <label className="block space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Physical &amp; mental energy</span>
                <span className="font-mono-tabular">{energyLevel} / 5</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={energyLevel}
                onChange={(e) => setEnergyLevel(Number(e.target.value))}
                className="w-full accent-teal-700"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Anxiety level</span>
                <span className="font-mono-tabular">{moodAnxiety} / 10</span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                value={moodAnxiety}
                onChange={(e) => setMoodAnxiety(Number(e.target.value))}
                className="w-full accent-teal-700"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                Possible triggers (up to {SCHEMA_LIMITS.MOOD_TRIGGERS_MAX})
              </span>
              <div className="flex flex-wrap gap-2">
                {TRIGGER_OPTIONS.map((t) => {
                  const active = selectedTriggers.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() =>
                        toggleItem(
                          selectedTriggers,
                          setSelectedTriggers,
                          t,
                          SCHEMA_LIMITS.MOOD_TRIGGERS_MAX,
                        )
                      }
                      className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
                        active
                          ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 font-medium'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                Supportive actions taken (up to {SCHEMA_LIMITS.MOOD_ACTIVITIES_MAX})
              </span>
              <div className="flex flex-wrap gap-2">
                {ACTIVITY_OPTIONS.map((act) => {
                  const active = selectedActivities.includes(act);
                  return (
                    <button
                      key={act}
                      type="button"
                      onClick={() =>
                        toggleItem(
                          selectedActivities,
                          setSelectedActivities,
                          act,
                          SCHEMA_LIMITS.MOOD_ACTIVITIES_MAX,
                        )
                      }
                      className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
                        active
                          ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/50 text-teal-900 dark:text-teal-200 font-medium'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {act}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Brief context note (optional)
            </span>
            <textarea
              rows={3}
              maxLength={SCHEMA_LIMITS.MOOD_NOTE_MAX}
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              placeholder="Anything worth remembering about today..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
          </label>

          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-teal-700 dark:text-teal-400 font-medium">
              {moodSavedNotice ? 'Mood record saved to your timeline.' : ''}
            </span>
            <button
              type="submit"
              disabled={savingMood}
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {savingMood ? 'Saving...' : 'Record Mood Log'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
