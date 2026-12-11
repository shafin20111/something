import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX, Play, Pause, RotateCcw, Check } from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';
import type { BreathingTechnique } from '../types';

interface PhaseStep {
  label: string;
  guidance: string;
  seconds: number;
  targetScale: number;
  toneHz: number;
}

interface TechniqueConfig {
  id: Exclude<BreathingTechnique, 'grounding_54321'>;
  name: string;
  subtitle: string;
  whenToUse: string;
  phases: PhaseStep[];
}

const BREATHING_PROTOCOLS: TechniqueConfig[] = [
  {
    id: 'physiological_sigh',
    name: 'Physiological Sigh',
    subtitle: '2.5s inhale · 1.5s top-up · 6s exhale',
    whenToUse: 'Fastest autonomic reset during acute panic or racing heart.',
    phases: [
      { label: 'Inhale', guidance: 'Breathe in gently through your nose', seconds: 2.5, targetScale: 1.18, toneHz: 329.63 },
      { label: 'Top-up Inhale', guidance: 'Take one small second sip of air', seconds: 1.5, targetScale: 1.32, toneHz: 392.0 },
      { label: 'Long Exhale', guidance: 'Let air fall out slowly through your mouth', seconds: 6.0, targetScale: 0.88, toneHz: 261.63 },
    ],
  },
  {
    id: '4-7-8',
    name: '4-7-8 Calming',
    subtitle: '4s inhale · 7s hold · 8s exhale',
    whenToUse: 'Quiets spirals before sleep or after a difficult wave.',
    phases: [
      { label: 'Inhale', guidance: 'Breathe in softly through your nose', seconds: 4, targetScale: 1.28, toneHz: 329.63 },
      { label: 'Hold', guidance: 'Let your shoulders drop while holding gently', seconds: 7, targetScale: 1.28, toneHz: 349.23 },
      { label: 'Exhale', guidance: 'Exhale steadily and completely', seconds: 8, targetScale: 0.88, toneHz: 261.63 },
    ],
  },
  {
    id: 'box',
    name: 'Box Breathing',
    subtitle: '4s in · 4s hold · 4s out · 4s rest',
    whenToUse: 'Steadies focus when feeling overwhelmed or scattered.',
    phases: [
      { label: 'Inhale', guidance: 'Steady breath in through your nose', seconds: 4, targetScale: 1.28, toneHz: 329.63 },
      { label: 'Hold', guidance: 'Soft pause at the top', seconds: 4, targetScale: 1.28, toneHz: 392.0 },
      { label: 'Exhale', guidance: 'Even release out', seconds: 4, targetScale: 0.88, toneHz: 293.66 },
      { label: 'Rest', guidance: 'Quiet stillness before the next breath', seconds: 4, targetScale: 0.88, toneHz: 261.63 },
    ],
  },
  {
    id: 'paced_5-5',
    name: 'Slow 5-5 Paced',
    subtitle: '5s inhale · 5s exhale',
    whenToUse: 'Balanced rhythm to restore heart-rate variability.',
    phases: [
      { label: 'Inhale', guidance: 'Slow, effortless belly breath in', seconds: 5, targetScale: 1.28, toneHz: 329.63 },
      { label: 'Exhale', guidance: 'Slow, unforced breath out', seconds: 5, targetScale: 0.88, toneHz: 261.63 },
    ],
  },
];

const GROUNDING_STEPS = [
  { count: 5, sense: 'See', prompt: 'Look around and notice 5 distinct shapes, colors, or objects near you.' },
  { count: 4, sense: 'Feel', prompt: 'Notice 4 physical sensations (your feet on the floor, fabric, temperature).' },
  { count: 3, sense: 'Hear', prompt: 'Listen for 3 quiet or distant sounds in the room or outside.' },
  { count: 2, sense: 'Smell', prompt: 'Notice 2 subtle scents in the air, tea, soap, or fresh air.' },
  { count: 1, sense: 'Taste / Anchor', prompt: 'Take 1 slow sip of water or rest your hand over your chest.' },
];

export function CalmNowView() {
  const { user, breathingSessions, saveBreathingSession } = useFirebase();

  const [mode, setMode] = useState<'breathing' | 'grounding'>('breathing');
  const [selectedProtocolId, setSelectedProtocolId] = useState<TechniqueConfig['id']>('physiological_sigh');
  const [isRunning, setIsRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [phaseElapsed, setPhaseElapsed] = useState(0);
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [cyclesCompleted, setCyclesCompleted] = useState(0);

  const [calmBefore, setCalmBefore] = useState(2);
  const [calmAfter, setCalmAfter] = useState(4);
  const [savingSession, setSavingSession] = useState(false);
  const [sessionSaved, setSessionSaved] = useState(false);

  const [groundingChecks, setGroundingChecks] = useState<number[]>([0, 0, 0, 0, 0]);
  const [imgFailed, setImgFailed] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);

  const activeProtocol = useMemo(
    () => BREATHING_PROTOCOLS.find((p) => p.id === selectedProtocolId) || BREATHING_PROTOCOLS[0],
    [selectedProtocolId],
  );

  const currentPhase = activeProtocol.phases[phaseIdx % activeProtocol.phases.length];

  const playSoftTone = useCallback(
    (freq: number) => {
      if (!soundEnabled) return;
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.04, ctx.currentTime + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.75);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.8);
      } catch {
        // Ignore audio playback issues cleanly
      }
    },
    [soundEnabled],
  );

  useEffect(() => {
    if (!isRunning) return;
    const tickMs = 100;
    const timer = window.setInterval(() => {
      setTotalSeconds((prev) => prev + 0.1);
      setPhaseElapsed((prev) => {
        const next = prev + 0.1;
        if (next >= currentPhase.seconds) {
          setPhaseIdx((prevIdx) => {
            const nextIdx = (prevIdx + 1) % activeProtocol.phases.length;
            if (nextIdx === 0) {
              setCyclesCompleted((c) => c + 1);
            }
            playSoftTone(activeProtocol.phases[nextIdx].toneHz);
            return nextIdx;
          });
          return 0;
        }
        return next;
      });
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [isRunning, currentPhase.seconds, activeProtocol.phases, playSoftTone]);

  const handleToggleRun = () => {
    if (!isRunning) {
      playSoftTone(currentPhase.toneHz);
    }
    setIsRunning((prev) => !prev);
  };

  const handleReset = () => {
    setIsRunning(false);
    setPhaseIdx(0);
    setPhaseElapsed(0);
    setTotalSeconds(0);
    setCyclesCompleted(0);
    setSessionSaved(false);
  };

  const handleSelectProtocol = (id: TechniqueConfig['id']) => {
    setSelectedProtocolId(id);
    setIsRunning(false);
    setPhaseIdx(0);
    setPhaseElapsed(0);
  };

  const handleSaveSession = async (techniqueOverride?: BreathingTechnique, durationOverride?: number) => {
    if (!user) return;
    setSavingSession(true);
    try {
      await saveBreathingSession({
        technique: techniqueOverride || selectedProtocolId,
        durationSeconds: Math.max(10, Math.round(durationOverride ?? totalSeconds)),
        calmBefore,
        calmAfter,
      });
      setSessionSaved(true);
      setTimeout(() => setSessionSaved(false), 3000);
    } finally {
      setSavingSession(false);
    }
  };

  const phaseRemaining = Math.max(0, currentPhase.seconds - phaseElapsed).toFixed(1);
  const circleScale = isRunning ? currentPhase.targetScale : 1;

  const totalGroundingChecked = groundingChecks.reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-medium text-slate-900 dark:text-slate-100 text-balance">
            Immediate calm &amp; panic relief
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Slow your nervous system first. You are safe to take the next sixty seconds one breath
            at a time.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 self-start">
          <button
            type="button"
            onClick={() => setMode('breathing')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'breathing'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Guided Breathing
          </button>
          <button
            type="button"
            onClick={() => setMode('grounding')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'grounding'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            5-4-3-2-1 Grounding
          </button>
        </div>
      </div>

      {mode === 'breathing' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Interactive Breathing Studio */}
          <section className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-6 sm:p-8 flex flex-col justify-between gap-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-medium text-slate-900 dark:text-slate-100">
                  {activeProtocol.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {activeProtocol.subtitle} · {activeProtocol.whenToUse}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                aria-label={soundEnabled ? 'Mute breath chimes' : 'Enable soft breath chimes'}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{soundEnabled ? 'Chime On' : 'Chime Off'}</span>
              </button>
            </div>

            {/* Breathing Circle Focal Anchor */}
            <div className="relative flex flex-col items-center justify-center py-8">
              <div
                style={{
                  transform: `scale(${circleScale})`,
                  transitionDuration: `${isRunning ? Math.round(currentPhase.seconds * 900) : 300}ms`,
                }}
                className="relative w-56 h-56 sm:w-64 sm:h-64 rounded-full overflow-hidden border border-teal-700/30 dark:border-teal-400/30 flex items-center justify-center transition-transform ease-in-out will-change-transform"
              >
                {!imgFailed ? (
                  <img
                    src="/src/assets/images/breathing_water_ripple.jpg"
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="absolute inset-0 w-full h-full object-cover opacity-85"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-teal-800 to-slate-900" />
                )}
                <div className="absolute inset-0 bg-teal-950/45" />
                <div className="relative z-10 text-center px-4 space-y-1 text-white">
                  <div className="text-lg font-display font-medium">
                    {isRunning ? currentPhase.label : 'Ready'}
                  </div>
                  <div className="font-mono-tabular text-3xl font-medium">
                    {isRunning ? `${phaseRemaining}s` : `${currentPhase.seconds}s`}
                  </div>
                </div>
              </div>

              <p className="mt-6 text-sm text-slate-700 dark:text-slate-200 text-center max-w-md min-h-[20px]">
                {isRunning
                  ? currentPhase.guidance
                  : 'Press Start Breathing and follow the circle slowly.'}
              </p>
            </div>

            {/* Controls & Session Metrics */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800 pt-5">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleToggleRun}
                  className="px-5 py-2.5 text-sm font-medium rounded-lg bg-teal-700 hover:bg-teal-800 text-white transition-colors flex items-center gap-2 whitespace-nowrap"
                >
                  {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{isRunning ? 'Pause' : totalSeconds > 0 ? 'Resume' : 'Start Breathing'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-3.5 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300 font-mono-tabular">
                <span>Elapsed {Math.round(totalSeconds)}s</span>
                <span aria-hidden="true">·</span>
                <span>Cycles {cyclesCompleted}</span>
              </div>
            </div>
          </section>

          {/* Protocol Selector + Post-Session Log */}
          <div className="space-y-6">
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-6 space-y-3">
              <h3 className="font-display text-lg font-medium text-slate-900 dark:text-slate-100">
                Breathing pace
              </h3>
              <div className="space-y-2">
                {BREATHING_PROTOCOLS.map((protocol) => {
                  const selected = protocol.id === selectedProtocolId;
                  return (
                    <button
                      key={protocol.id}
                      type="button"
                      onClick={() => handleSelectProtocol(protocol.id)}
                      className={`w-full text-left p-3.5 rounded-lg border transition-colors ${
                        selected
                          ? 'border-teal-700 bg-teal-50/70 dark:bg-teal-950/50 text-teal-950 dark:text-teal-100'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="text-sm font-semibold">{protocol.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular mt-0.5">
                        {protocol.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-6 space-y-4">
              <h3 className="font-display text-lg font-medium text-slate-900 dark:text-slate-100">
                Log calm check
              </h3>
              <div className="space-y-3">
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
                    <span>Calm before</span>
                    <span className="font-mono-tabular">{calmBefore}/5</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={calmBefore}
                    onChange={(e) => setCalmBefore(Number(e.target.value))}
                    className="w-full accent-teal-700"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
                    <span>Calm after</span>
                    <span className="font-mono-tabular">{calmAfter}/5</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={calmAfter}
                    onChange={(e) => setCalmAfter(Number(e.target.value))}
                    className="w-full accent-teal-700"
                  />
                </label>
              </div>

              {user ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={savingSession || totalSeconds < 10}
                    onClick={() => void handleSaveSession()}
                    className="w-full px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition-opacity disabled:opacity-45"
                  >
                    {savingSession
                      ? 'Saving...'
                      : totalSeconds < 10
                        ? 'Breathe 10s+ to save session'
                        : 'Save Breathing Session'}
                  </button>
                  {sessionSaved && (
                    <p className="text-xs text-teal-700 dark:text-teal-400 font-medium">
                      Session saved to your recovery log.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Sign in from Overview to save breathing sessions to your weekly calm tracker.
                </p>
              )}

              {breathingSessions.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Recent sessions
                  </p>
                  {breathingSessions.slice(0, 3).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 font-mono-tabular"
                    >
                      <span className="capitalize">{s.technique.replace('_', ' ')}</span>
                      <span>
                        {s.durationSeconds}s · {s.calmBefore}→{s.calmAfter}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-6 space-y-6">
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="font-display text-xl font-medium text-slate-900 dark:text-slate-100">
                  5-4-3-2-1 sensory grounding
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Tap each circle as you notice something real in your surroundings right now.
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-medium text-teal-700 dark:text-teal-400">
                {totalGroundingChecked} / 15 noticed
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {GROUNDING_STEPS.map((step, stepIndex) => {
                const completedCount = groundingChecks[stepIndex];
                return (
                  <div
                    key={step.sense}
                    className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {step.count} things you can {step.sense.toLowerCase()}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{step.prompt}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {Array.from({ length: step.count }).map((_, dotIdx) => {
                        const checked = dotIdx < completedCount;
                        return (
                          <button
                            key={dotIdx}
                            type="button"
                            aria-label={`Mark ${step.sense} item ${dotIdx + 1}`}
                            onClick={() => {
                              setGroundingChecks((prev) => {
                                const next = [...prev];
                                next[stepIndex] =
                                  dotIdx + 1 === prev[stepIndex] ? dotIdx : dotIdx + 1;
                                return next;
                              });
                            }}
                            className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors ${
                              checked
                                ? 'bg-teal-700 border-teal-700 text-white'
                                : 'border-slate-300 dark:border-slate-700 text-slate-400 hover:border-teal-600'
                            }`}
                          >
                            {checked ? <Check className="w-4 h-4" /> : <span className="font-mono-tabular text-xs">{dotIdx + 1}</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setGroundingChecks([0, 0, 0, 0, 0])}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Reset Grounding Checklist
              </button>
              {user && totalGroundingChecked === 15 && (
                <button
                  type="button"
                  disabled={savingSession}
                  onClick={() => void handleSaveSession('grounding_54321', 120)}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800"
                >
                  Save Completed Grounding
                </button>
              )}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-6 space-y-4">
            <h3 className="font-display text-lg font-medium text-slate-900 dark:text-slate-100">
              Physical body resets
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <div className="py-3 first:pt-0">
                <p className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
                  Cool temperature cue
                </p>
                Hold a cool glass of water against your cheeks or splash cool water on your face for
                15 seconds to trigger a calming heart-rate reflex.
              </div>
              <div className="py-3">
                <p className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
                  Unclench jaw &amp; shoulders
                </p>
                Let your tongue rest gently off the roof of your mouth and let your shoulders drop
                two inches away from your ears.
              </div>
              <div className="py-3 last:pb-0">
                <p className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
                  Reminder for panic peaks
                </p>
                A panic wave is an adrenaline surge, not danger. Even without fighting it, the wave
                naturally peaks and recedes within minutes.
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
