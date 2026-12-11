import { useMemo, useState, type FormEvent } from 'react';
import { RefreshCw, Search, Trash2, Edit3 } from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';
import {
  COGNITIVE_DISTORTIONS,
  JOURNAL_PROMPTS,
  SCHEMA_LIMITS,
  type JournalEntry,
  type JournalEntryType,
} from '../types';

const ENTRY_TYPE_LABELS: Record<JournalEntryType, string> = {
  freewrite: 'Free Reflection',
  cbt_reframe: 'CBT Thought Record',
  gratitude: 'Small Gratitudes',
  compassion: 'Self-Compassion',
};

export function JournalView() {
  const { user, journalEntries, saveJournalEntry, deleteJournalEntry, signIn } = useFirebase();

  const [entryType, setEntryType] = useState<JournalEntryType>('freewrite');
  const [promptIdx, setPromptIdx] = useState(0);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [cognitiveDistortion, setCognitiveDistortion] = useState(COGNITIVE_DISTORTIONS[0]);
  const [reframedThought, setReframedThought] = useState('');
  const [moodBefore, setMoodBefore] = useState(2);
  const [moodAfter, setMoodAfter] = useState(3);
  const [tagsRaw, setTagsRaw] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  const [filterType, setFilterType] = useState<JournalEntryType | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const currentPrompts = JOURNAL_PROMPTS[entryType];
  const activePrompt = currentPrompts[promptIdx % currentPrompts.length];

  const filteredEntries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return journalEntries.filter((entry) => {
      if (filterType !== 'all' && entry.entryType !== filterType) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.content.toLowerCase().includes(q) ||
        entry.reframedThought.toLowerCase().includes(q)
      );
    });
  }, [journalEntries, filterType, searchTerm]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setReframedThought('');
    setTagsRaw('');
    setMoodBefore(2);
    setMoodAfter(3);
  };

  const handleLoadForEdit = (entry: JournalEntry) => {
    setEditingId(entry.id);
    setEntryType(entry.entryType);
    setTitle(entry.title);
    setContent(entry.content);
    setCognitiveDistortion(entry.cognitiveDistortion || COGNITIVE_DISTORTIONS[0]);
    setReframedThought(entry.reframedThought);
    setMoodBefore(entry.moodBefore);
    setMoodAfter(entry.moodAfter);
    setTagsRaw(entry.tags.join(', '));
    setSelectedEntry(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const parsedTags = tagsRaw
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      await saveJournalEntry(
        {
          entryType,
          title,
          promptUsed: activePrompt,
          content,
          cognitiveDistortion: entryType === 'cbt_reframe' ? cognitiveDistortion : '',
          reframedThought: entryType === 'cbt_reframe' ? reframedThought : '',
          moodBefore,
          moodAfter,
          tags: parsedTags,
        },
        editingId || undefined,
      );
      resetForm();
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-8 max-w-2xl mx-auto text-center space-y-4">
        <h1 className="font-display text-2xl font-medium text-slate-900 dark:text-slate-100">
          Private Therapeutic Journal &amp; CBT Reframing
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Sign in with Google to write encrypted-in-transit, strictly owner-only reflections, CBT
          thought records, and self-compassion letters.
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
      {/* Quiet Editorial Studio Header */}
      <section className="grid grid-cols-1 lg:grid-cols-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] overflow-hidden items-stretch">
        <div className="lg:col-span-2 p-6 sm:p-8 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-medium text-slate-900 dark:text-slate-100 text-balance">
              Therapeutic journal &amp; thought reframing
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Put heavy thoughts onto paper so you do not have to carry them alone in working memory.
              Use CBT thought records when critical self-talk spirals.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 self-start">
            {(Object.keys(ENTRY_TYPE_LABELS) as JournalEntryType[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setEntryType(mode);
                  setPromptIdx(0);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  entryType === mode
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {ENTRY_TYPE_LABELS[mode]}
              </button>
            ))}
          </div>
        </div>

        <div className="relative min-h-[160px] lg:min-h-full bg-slate-100 dark:bg-slate-900">
          {!imgFailed ? (
            <img
              src="/src/assets/images/journal_botanical_still.jpg"
              alt="Open linen-bound journal and brass pen beside eucalyptus on stone"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-teal-900/20 to-slate-200 dark:to-slate-800" />
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Composer */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-6 space-y-5"
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="space-y-1">
              <span className="text-xs font-medium text-teal-700 dark:text-teal-400">
                Gentle prompt
              </span>
              <p className="text-sm text-slate-700 dark:text-slate-200 italic leading-relaxed">
                {activePrompt}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPromptIdx((i) => i + 1)}
              aria-label="Next reflection prompt"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Entry title
            </span>
            <input
              type="text"
              required
              maxLength={SCHEMA_LIMITS.JOURNAL_TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give this moment a quiet headline..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {entryType === 'cbt_reframe'
                ? 'Situation & automatic thought (write what feels true right now)'
                : 'Your reflection'}
            </span>
            <textarea
              required
              rows={6}
              maxLength={SCHEMA_LIMITS.JOURNAL_CONTENT_MAX}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write freely without editing yourself..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 leading-relaxed placeholder:text-slate-400"
            />
          </label>

          {entryType === 'cbt_reframe' && (
            <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="space-y-2">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                  Notice any thinking trap (cognitive distortion)
                </span>
                <div className="flex flex-wrap gap-2">
                  {COGNITIVE_DISTORTIONS.map((dist) => (
                    <button
                      key={dist}
                      type="button"
                      onClick={() => setCognitiveDistortion(dist)}
                      className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
                        cognitiveDistortion === dist
                          ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/50 text-teal-900 dark:text-teal-200 font-medium'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {dist}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Balanced, kinder alternative perspective
                </span>
                <textarea
                  rows={3}
                  maxLength={SCHEMA_LIMITS.REFRAME_MAX}
                  value={reframedThought}
                  onChange={(e) => setReframedThought(e.target.value)}
                  placeholder="What is a grounded, realistic way to view this without harshness?"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                />
              </label>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block space-y-1">
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
                <span>Mood before writing</span>
                <span className="font-mono-tabular">{moodBefore}/5</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={moodBefore}
                onChange={(e) => setMoodBefore(Number(e.target.value))}
                className="w-full accent-teal-700"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
                <span>Mood after writing</span>
                <span className="font-mono-tabular">{moodAfter}/5</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={moodAfter}
                onChange={(e) => setMoodAfter(Number(e.target.value))}
                className="w-full accent-teal-700"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-slate-600 dark:text-slate-300">
                Themes (comma-separated)
              </span>
              <input
                type="text"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="sleep, boundaries, relief"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-4 pt-2">
            <span className="text-xs text-teal-700 dark:text-teal-400 font-medium">
              {savedBanner ? 'Entry saved privately.' : ''}
            </span>
            <div className="flex items-center gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                {saving ? 'Saving...' : editingId ? 'Update Entry' : 'Save Entry'}
              </button>
            </div>
          </div>
        </form>

        {/* Past Entries Archive */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-6 space-y-4">
          <div className="space-y-3">
            <h2 className="font-display text-xl font-medium text-slate-900 dark:text-slate-100">
              Journal archive
            </h2>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search entries..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {(['all', 'freewrite', 'cbt_reframe', 'gratitude', 'compassion'] as const).map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFilterType(t)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                      filterType === t
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {t === 'all' ? 'All' : ENTRY_TYPE_LABELS[t]}
                  </button>
                ),
              )}
            </div>
          </div>

          {selectedEntry ? (
            <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setSelectedEntry(null)}
                  className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
                >
                  Back to list
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleLoadForEdit(selectedEntry)}
                    aria-label="Edit entry"
                    className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void deleteJournalEntry(selectedEntry.id);
                      setSelectedEntry(null);
                    }}
                    aria-label="Delete entry"
                    className="p-1.5 text-slate-500 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{ENTRY_TYPE_LABELS[selectedEntry.entryType]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    {new Date(selectedEntry.createdAtMs).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="font-display text-lg font-medium text-slate-900 dark:text-slate-100">
                  {selectedEntry.title}
                </h3>
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                {selectedEntry.content}
              </p>

              {selectedEntry.reframedThought && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1">
                  <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
                    Balanced reframe
                    {selectedEntry.cognitiveDistortion
                      ? ` · ${selectedEntry.cognitiveDistortion}`
                      : ''}
                  </p>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {selectedEntry.reframedThought}
                  </p>
                </div>
              )}

              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                Mood shift: {selectedEntry.moodBefore}/5 → {selectedEntry.moodAfter}/5
              </div>
            </div>
          ) : filteredEntries.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              No journal entries match your view yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[520px] overflow-y-auto">
              {filteredEntries.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSelectedEntry(entry)}
                  className="w-full text-left py-3.5 first:pt-0 last:pb-0 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 px-1 rounded transition-colors space-y-1"
                >
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{ENTRY_TYPE_LABELS[entry.entryType]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {new Date(entry.createdAtMs).toLocaleDateString()}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {entry.moodBefore}→{entry.moodAfter}
                    </span>
                  </div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {entry.title}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {entry.content}
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
