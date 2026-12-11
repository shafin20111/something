import { useMemo, useState } from 'react';
import { Trash2, ArrowRight, Sun, Moon } from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';
import { MOOD_SCORE_DESCRIPTIONS, type ViewId } from '../types';

interface OverviewViewProps {
  onSelectView: (view: ViewId) => void;
}

type RangeDays = 7 | 14 | 30;

export function OverviewView({ onSelectView }: OverviewViewProps) {
  const {
    authReady,
    user,
    dataLoading,
    authError,
    profile,
    moodLogs,
    checkIns,
    journalEntries,
    breathingSessions,
    signIn,
    deleteMoodLog,
  } = useFirebase();

  const [rangeDays, setRangeDays] = useState<RangeDays>(14);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const todayFormatted = useMemo(() => {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }).format(new Date());
  }, []);

  const kpis = useMemo(() => {
    const now = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const recentMoods = moodLogs.filter((m) => now - m.createdAtMs <= sevenDaysMs);
    const avgMood =
      recentMoods.length > 0
        ? (recentMoods.reduce((acc, m) => acc + m.moodScore, 0) / recentMoods.length).toFixed(1)
        : '—';

    const uniqueDays = new Set<string>();
    moodLogs.forEach((m) => uniqueDays.add(m.dateKey));
    checkIns.forEach((c) => uniqueDays.add(c.dateKey));

    const recentBreathSeconds = breathingSessions
      .filter((b) => now - b.createdAtMs <= sevenDaysMs)
      .reduce((acc, b) => acc + b.durationSeconds, 0);
    const breathMinutes = Math.round(recentBreathSeconds / 60);

    return {
      avgMood,
      activeDays: uniqueDays.size,
      breathMinutes,
      journalCount: journalEntries.length,
    };
  }, [moodLogs, checkIns, breathingSessions, journalEntries]);

  const chartSeries = useMemo(() => {
    const cutoff = Date.now() - rangeDays * 24 * 60 * 60 * 1000;
    return moodLogs
      .filter((m) => m.createdAtMs >= cutoff)
      .slice()
      .sort((a, b) => a.createdAtMs - b.createdAtMs);
  }, [moodLogs, rangeDays]);

  const patternInsights = useMemo(() => {
    if (moodLogs.length < 2) return [];
    const insights: { title: string; detail: string }[] = [];

    const wellRested = moodLogs.filter((m) => m.sleepHours >= 7);
    const lowSleep = moodLogs.filter((m) => m.sleepHours < 7);
    if (wellRested.length > 0 && lowSleep.length > 0) {
      const avgRested =
        wellRested.reduce((a, b) => a + b.moodScore, 0) / wellRested.length;
      const avgTired =
        lowSleep.reduce((a, b) => a + b.moodScore, 0) / lowSleep.length;
      const diff = (avgRested - avgTired).toFixed(1);
      if (Number(diff) > 0) {
        insights.push({
          title: 'Sleep and emotional steadiness',
          detail: `On days with 7+ hours of sleep, your average mood score is +${diff} points higher (${avgRested.toFixed(1)} vs ${avgTired.toFixed(1)}).`,
        });
      }
    }

    const activityCounts = new Map<string, { totalMood: number; count: number }>();
    moodLogs.forEach((log) => {
      log.activities.forEach((act) => {
        const prev = activityCounts.get(act) || { totalMood: 0, count: 0 };
        activityCounts.set(act, {
          totalMood: prev.totalMood + log.moodScore,
          count: prev.count + 1,
        });
      });
    });

    let topActivity: { name: string; avg: number; count: number } | null = null;
    activityCounts.forEach((val, key) => {
      const avg = val.totalMood / val.count;
      if (!topActivity || avg > topActivity.avg) {
        topActivity = { name: key, avg, count: val.count };
      }
    });

    if (topActivity !== null) {
      const chosen = topActivity as { name: string; avg: number; count: number };
      insights.push({
        title: 'Most supportive daily action',
        detail: `"${chosen.name}" appears across ${chosen.count} ${chosen.count === 1 ? 'entry' : 'entries'} with an average mood of ${chosen.avg.toFixed(1)} / 5.`,
      });
    }

    const triggerCounts = new Map<string, number>();
    moodLogs.forEach((log) => {
      log.triggers.forEach((t) => {
        triggerCounts.set(t, (triggerCounts.get(t) || 0) + 1);
      });
    });

    let topTrigger: { name: string; count: number } | null = null;
    triggerCounts.forEach((count, name) => {
      if (!topTrigger || count > topTrigger.count) {
        topTrigger = { name, count };
      }
    });

    if (topTrigger !== null) {
      const chosenTrigger = topTrigger as { name: string; count: number };
      insights.push({
        title: 'Recurring stressor to prepare for',
        detail: `"${chosenTrigger.name}" was noted in ${chosenTrigger.count} recent ${chosenTrigger.count === 1 ? 'log' : 'logs'}. Consider adding a gentle buffer on those days.`,
      });
    }

    return insights.slice(0, 3);
  }, [moodLogs]);

  const chartWidth = 720;
  const chartHeight = 220;
  const padX = 36;
  const padY = 24;
  const plotW = chartWidth - padX * 2;
  const plotH = chartHeight - padY * 2;

  const moodPoints = useMemo(() => {
    if (chartSeries.length === 0) return [];
    return chartSeries.map((entry, idx) => {
      const x =
        chartSeries.length === 1
          ? padX + plotW / 2
          : padX + (idx / (chartSeries.length - 1)) * plotW;
      const moodY = padY + ((5 - entry.moodScore) / 4) * plotH;
      const anxietyScaled = entry.anxietyLevel / 2.5 + 1;
      const anxietyY = padY + ((5 - Math.min(5, Math.max(1, anxietyScaled))) / 4) * plotH;
      return { x, moodY, anxietyY, entry };
    });
  }, [chartSeries, plotW, plotH]);

  const moodPathD = useMemo(() => {
    if (moodPoints.length === 0) return '';
    return moodPoints
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.moodY.toFixed(1)}`)
      .join(' ');
  }, [moodPoints]);

  const anxietyPathD = useMemo(() => {
    if (moodPoints.length === 0) return '';
    return moodPoints
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.anxietyY.toFixed(1)}`)
      .join(' ');
  }, [moodPoints]);

  const greetingName = profile?.displayName || user?.displayName?.split(' ')[0] || 'there';

  return (
    <div className="space-y-8">
      {/* Editorial Hero Sanctuary Banner */}
      <section className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 min-h-[240px] flex items-end">
        {!heroImgFailed ? (
          <img
            src="/src/assets/images/hero_sanctuary_morning.jpg"
            alt="Quiet sunlit window nook overlooking misty evergreen pine hills"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-teal-950 via-slate-900 to-slate-800"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-slate-950/20"
        />

        <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs text-slate-200/90 font-medium">
              <span>{todayFormatted}</span>
              <span aria-hidden="true">·</span>
              <span>One gentle step at a time</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-medium text-white text-balance leading-tight">
              {user ? `Welcome back, ${greetingName}` : 'A quiet space to steady your day'}
            </h1>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">
              Track daily emotional patterns, practice guided CBT reframing, or use immediate
              panic-relief breathing whenever waves hit.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => onSelectView('checkin')}
                className="px-4 py-2.5 text-sm font-medium rounded-lg bg-white text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2"
              >
                <span>Log Daily Check-In</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={signIn}
                disabled={!authReady}
                className="px-4 py-2.5 text-sm font-medium rounded-lg bg-white text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                Sign in with Google to Sync
              </button>
            )}
          </div>
        </div>
      </section>

      {authError && (
        <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
          Sign-in could not be completed: {authError}
        </div>
      )}

      {!user && authReady && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <h2 className="font-display text-xl font-medium text-slate-900 dark:text-slate-100">
              Immediate relief is always open
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              You can start guided panic breathing or 5-4-3-2-1 sensory grounding right now without
              an account. Sign in with Google when you are ready to save private mood trends and
              journal entries across sessions.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onSelectView('calm')}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Open Calm Now
            </button>
            <button
              type="button"
              onClick={signIn}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors whitespace-nowrap"
            >
              Sign in with Google
            </button>
          </div>
        </section>
      )}

      {/* 4-Column KPI Strip */}
      <section
        aria-label="Weekly emotional well-being metrics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            7-day mood average
          </p>
          <p className="font-mono-tabular text-2xl font-medium text-slate-900 dark:text-slate-100">
            {kpis.avgMood}
            {kpis.avgMood !== '—' && (
              <span className="text-sm text-slate-400 dark:text-slate-500"> / 5</span>
            )}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Days checked in
          </p>
          <p className="font-mono-tabular text-2xl font-medium text-slate-900 dark:text-slate-100">
            {kpis.activeDays}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Breathing minutes (7d)
          </p>
          <p className="font-mono-tabular text-2xl font-medium text-slate-900 dark:text-slate-100">
            {kpis.breathMinutes}
            <span className="text-sm text-slate-400 dark:text-slate-500"> min</span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Journal reflections
          </p>
          <p className="font-mono-tabular text-2xl font-medium text-slate-900 dark:text-slate-100">
            {kpis.journalCount}
          </p>
        </div>
      </section>

      {/* Main Content Split: Chart + Recovery Patterns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-medium text-slate-900 dark:text-slate-100">
                Mood and anxiety trajectory
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Teal shows daily mood (1–5) · Slate dashed shows scaled anxiety load
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/70 self-start">
              {([7, 14, 30] as RangeDays[]).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setRangeDays(days)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    rangeDays === days
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {days}D
                </button>
              ))}
            </div>
          </div>

          {dataLoading ? (
            <div className="h-[220px] w-full rounded-lg bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
          ) : chartSeries.length === 0 ? (
            <div className="h-[220px] flex flex-col items-center justify-center text-center px-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-sm">
                {user
                  ? 'No mood entries logged in this timeframe yet. Your trajectory appears as soon as you record your first check-in.'
                  : 'Sign in and record daily mood logs to track how sleep, triggers, and calming practices shape your recovery.'}
              </p>
              <button
                type="button"
                onClick={() => (user ? onSelectView('checkin') : void signIn())}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors whitespace-nowrap"
              >
                {user ? 'Log First Mood Entry' : 'Sign in to Track'}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  className="w-full h-[220px] min-w-[460px]"
                  role="img"
                  aria-label="Mood and anxiety chart over time"
                >
                  {[1, 2, 3, 4, 5].map((level) => {
                    const y = padY + ((5 - level) / 4) * plotH;
                    return (
                      <g key={level}>
                        <line
                          x1={padX}
                          y1={y}
                          x2={chartWidth - padX}
                          y2={y}
                          stroke="currentColor"
                          className="text-slate-200 dark:text-slate-800"
                          strokeWidth="1"
                        />
                        <text
                          x={10}
                          y={y + 4}
                          className="fill-slate-400 dark:fill-slate-500 text-[11px] font-mono-tabular"
                        >
                          {level}
                        </text>
                      </g>
                    );
                  })}

                  {anxietyPathD && (
                    <path
                      d={anxietyPathD}
                      fill="none"
                      stroke="currentColor"
                      className="text-slate-400 dark:text-slate-500"
                      strokeWidth="1.75"
                      strokeDasharray="4 4"
                    />
                  )}

                  {moodPathD && (
                    <path
                      d={moodPathD}
                      fill="none"
                      stroke="#0f766e"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {moodPoints.map((pt, idx) => (
                    <g key={pt.entry.id}>
                      <circle
                        cx={pt.x}
                        cy={pt.moodY}
                        r={hoveredIdx === idx ? 6 : 4}
                        fill="#0f766e"
                        stroke="#ffffff"
                        strokeWidth="2"
                        className="cursor-pointer transition-transform"
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                      />
                    </g>
                  ))}
                </svg>
              </div>

              {hoveredIdx !== null && moodPoints[hoveredIdx] && (
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-2.5">
                  <span className="font-mono-tabular font-medium text-slate-900 dark:text-slate-100">
                    {moodPoints[hoveredIdx].entry.dateKey}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Mood {moodPoints[hoveredIdx].entry.moodScore}/5 (
                    {moodPoints[hoveredIdx].entry.moodLabel})
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Anxiety {moodPoints[hoveredIdx].entry.anxietyLevel}/10</span>
                  <span aria-hidden="true">·</span>
                  <span>Sleep {moodPoints[hoveredIdx].entry.sleepHours}h</span>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Recovery Patterns Column */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-6 space-y-5">
          <h2 className="font-display text-xl font-medium text-slate-900 dark:text-slate-100">
            Observed patterns
          </h2>

          {patternInsights.length === 0 ? (
            <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <p>
                Log at least two mood entries with sleep hours and daily actions to reveal gentle
                patterns in what lifts or drains your baseline.
              </p>
              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Evidence-backed anchors
                </p>
                <div className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                  <Sun className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                  <span>5 minutes of outdoor morning light helps regulate circadian energy.</span>
                </div>
                <div className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                  <Moon className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                  <span>
                    Slow double-inhale physiological sighs calm acute panic within 60 seconds.
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {patternInsights.map((ins) => (
                <div key={ins.title} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {ins.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {ins.detail}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Mood Logs Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-medium text-slate-900 dark:text-slate-100">
            Recent mood records
          </h2>
          {user && (
            <button
              type="button"
              onClick={() => onSelectView('checkin')}
              className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
            >
              Add entry
            </button>
          )}
        </div>

        {dataLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-10 rounded bg-slate-100 dark:bg-slate-800/60 animate-pulse"
              />
            ))}
          </div>
        ) : moodLogs.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
            No mood records yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Date</th>
                  <th className="py-2.5 pr-4 font-medium">Mood</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Score</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Anxiety</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Sleep</th>
                  <th className="py-2.5 pr-4 font-medium">Note</th>
                  <th className="py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {moodLogs.slice(0, 10).map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-2.5 pr-4 font-mono-tabular text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {log.dateKey}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {log.moodLabel}
                      <span className="text-xs text-slate-400 ml-1.5">
                        ({MOOD_SCORE_DESCRIPTIONS[log.moodScore]?.label.split(' · ')[1]})
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono-tabular text-right text-slate-900 dark:text-slate-100">
                      {log.moodScore}/5
                    </td>
                    <td className="py-2.5 pr-4 font-mono-tabular text-right text-slate-600 dark:text-slate-300">
                      {log.anxietyLevel}/10
                    </td>
                    <td className="py-2.5 pr-4 font-mono-tabular text-right text-slate-600 dark:text-slate-300">
                      {log.sleepHours}h
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-slate-600 dark:text-slate-300 max-w-xs truncate">
                      {log.note || '—'}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => void deleteMoodLog(log.id)}
                        aria-label={`Delete mood log from ${log.dateKey}`}
                        className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
