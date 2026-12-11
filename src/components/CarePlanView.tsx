import { useEffect, useState, type FormEvent } from 'react';
import { Plus, X, PhoneCall } from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';
import { SCHEMA_LIMITS } from '../types';

type PlanSectionKey =
  | 'warningSigns'
  | 'copingStrategies'
  | 'groundingReminders'
  | 'reasonsToKeepGoing'
  | 'trustedContacts';

const SECTION_META: {
  key: PlanSectionKey;
  title: string;
  hint: string;
  placeholder: string;
  max: number;
}[] = [
  {
    key: 'warningSigns',
    title: '01. Early warning signs',
    hint: 'Thoughts, sleep changes, or body signals that tell you a heavy episode is building.',
    placeholder: 'e.g. Ignoring messages for 2 days, waking at 3am',
    max: SCHEMA_LIMITS.SAFETY_ITEMS_MAX,
  },
  {
    key: 'copingStrategies',
    title: '02. Steps I can take on my own',
    hint: 'Low-energy actions that reliably take the edge off without needing anyone else.',
    placeholder: 'e.g. Cool shower, physiological sigh for 2 minutes, sit outside',
    max: SCHEMA_LIMITS.SAFETY_ITEMS_MAX,
  },
  {
    key: 'groundingReminders',
    title: '03. Grounding reminders to read when exhausted',
    hint: 'Truths your steadier self wants your overwhelmed self to remember.',
    placeholder: 'e.g. Feelings are weather, not permanent verdicts',
    max: SCHEMA_LIMITS.SAFETY_ITEMS_MAX,
  },
  {
    key: 'reasonsToKeepGoing',
    title: '04. Anchors & things worth staying for',
    hint: 'People, pets, small rituals, or future moments that matter to you.',
    placeholder: 'e.g. My dog, morning coffee on weekends, my sister',
    max: SCHEMA_LIMITS.SAFETY_ITEMS_MAX,
  },
  {
    key: 'trustedContacts',
    title: '05. Safe people & professionals to reach out to',
    hint: 'Names and phone numbers of friends, family, or care providers.',
    placeholder: 'e.g. Maya (Sister) — 555-0142',
    max: SCHEMA_LIMITS.SAFETY_CONTACTS_MAX,
  },
];

export function CarePlanView() {
  const { user, safetyPlan, saveSafetyPlan, signIn } = useFirebase();

  const [draft, setDraft] = useState<Record<PlanSectionKey, string[]>>({
    warningSigns: [],
    copingStrategies: [],
    groundingReminders: [],
    reasonsToKeepGoing: [],
    trustedContacts: [],
  });
  const [inputs, setInputs] = useState<Record<PlanSectionKey, string>>({
    warningSigns: '',
    copingStrategies: '',
    groundingReminders: '',
    reasonsToKeepGoing: '',
    trustedContacts: '',
  });
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (safetyPlan) {
      setDraft({
        warningSigns: safetyPlan.warningSigns,
        copingStrategies: safetyPlan.copingStrategies,
        groundingReminders: safetyPlan.groundingReminders,
        reasonsToKeepGoing: safetyPlan.reasonsToKeepGoing,
        trustedContacts: safetyPlan.trustedContacts,
      });
    }
  }, [safetyPlan]);

  const handleAddItem = (key: PlanSectionKey, max: number) => {
    const clean = inputs[key].trim().slice(
      0,
      key === 'trustedContacts'
        ? SCHEMA_LIMITS.SAFETY_CONTACT_LEN
        : SCHEMA_LIMITS.SAFETY_ITEM_LEN,
    );
    if (!clean || draft[key].length >= max) return;
    setDraft((prev) => ({
      ...prev,
      [key]: [...prev[key], clean],
    }));
    setInputs((prev) => ({ ...prev, [key]: '' }));
  };

  const handleRemoveItem = (key: PlanSectionKey, idx: number) => {
    setDraft((prev) => ({
      ...prev,
      [key]: prev[key].filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      await saveSafetyPlan(draft);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-medium text-slate-900 dark:text-slate-100">
          Personal safety &amp; care plan
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">
          Prepare a calm, clear plan while your mind is steady so you never have to invent next
          steps during a heavy low or crisis.
        </p>
      </div>

      {/* Immediate Support Resources (Always visible, signed in or out) */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-6 space-y-4">
        <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
          <PhoneCall className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          <h2 className="font-display text-xl font-medium">
            24/7 confidential human support
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              988 Suicide &amp; Crisis Lifeline
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Call or text <span className="font-mono-tabular font-semibold">988</span> (US &amp;
              Canada) for free, confidential support anytime.
            </p>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              Crisis Text Line
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Text <span className="font-mono-tabular font-semibold">HOME</span> to{' '}
              <span className="font-mono-tabular font-semibold">741741</span> to connect with a
              crisis counselor by text.
            </p>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              International Helplines
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Find local free support worldwide at{' '}
              <a
                href="https://findahelpline.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-teal-700 dark:text-teal-400 underline"
              >
                findahelpline.com
              </a>
              .
            </p>
          </div>
        </div>
      </section>

      {!user ? (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Sign in with Google to save your private 5-step safety plan privately in your account.
          </p>
          <button
            type="button"
            onClick={signIn}
            className="px-4 py-2 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
          >
            Sign in with Google
          </button>
        </section>
      ) : (
        <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {SECTION_META.map((sec) => (
              <section
                key={sec.key}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-6 space-y-4"
              >
                <div>
                  <h3 className="font-display text-lg font-medium text-slate-900 dark:text-slate-100">
                    {sec.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{sec.hint}</p>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={inputs[sec.key]}
                    onChange={(e) =>
                      setInputs((prev) => ({ ...prev, [sec.key]: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddItem(sec.key, sec.max);
                      }
                    }}
                    placeholder={sec.placeholder}
                    className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddItem(sec.key, sec.max)}
                    disabled={draft[sec.key].length >= sec.max}
                    aria-label={`Add item to ${sec.title}`}
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {draft[sec.key].length === 0 ? (
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    No items added yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {draft[sec.key].map((item, idx) => (
                      <li
                        key={`${sec.key}-${idx}`}
                        className="py-2 flex items-center justify-between gap-3 text-sm text-slate-800 dark:text-slate-200"
                      >
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(sec.key, idx)}
                          aria-label="Remove item"
                          className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-teal-700 dark:text-teal-400 font-medium">
              {savedNotice ? 'Safety plan saved privately.' : ''}
            </span>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {saving ? 'Saving...' : 'Save Safety Plan'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
