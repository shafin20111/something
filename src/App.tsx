import { useEffect, useState } from 'react';
import { LogOut, Moon, Sun, ShieldCheck } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopBar } from './components/TopBar';
import { OverviewView } from './components/OverviewView';
import { CheckInView } from './components/CheckInView';
import { JournalView } from './components/JournalView';
import { CalmNowView } from './components/CalmNowView';
import { CarePlanView } from './components/CarePlanView';
import { FirebaseProvider, useFirebase } from './context/FirebaseContext';
import type { ViewId } from './types';

function WorkspaceShell() {
  const { authReady, user, profile, signIn, logout, updateThemePreference } = useFirebase();
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [theme, setTheme] = useState<'daylight' | 'dusk'>(() => {
    return localStorage.getItem('solace_theme') === 'dusk' ? 'dusk' : 'daylight';
  });

  useEffect(() => {
    if (profile?.preferredTheme) {
      setTheme(profile.preferredTheme);
    }
  }, [profile?.preferredTheme]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dusk') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('solace_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === 'daylight' ? 'dusk' : 'daylight';
    setTheme(next);
    if (user) {
      void updateThemePreference(next);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8f7] dark:bg-[#0b1413] text-[#142220] dark:text-[#e6efed]">
      <TopBar activeView={activeView} onSelectView={setActiveView} />

      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col xl:flex-row gap-8">
        {/* Desktop Workspace Rail */}
        <aside className="xl:w-[248px] shrink-0 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-5 space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Account &amp; privacy
              </p>
              {user ? (
                <>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {user.displayName || 'Signed-in member'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {user.email}
                  </p>
                </>
              ) : (
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Your entries are strictly private to your signed-in account.
                </p>
              )}
            </div>

            {user ? (
              <button
                type="button"
                onClick={() => void logout()}
                className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center gap-2 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={!authReady}
                onClick={() => void signIn()}
                className="w-full px-3 py-2 text-xs font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors disabled:opacity-60"
              >
                Sign in with Google
              </button>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Lighting mode
              </span>
              <button
                type="button"
                onClick={toggleTheme}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                {theme === 'daylight' ? (
                  <>
                    <Moon className="w-3.5 h-3.5" />
                    <span>Dusk</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5" />
                    <span>Daylight</span>
                  </>
                )}
              </button>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-800 dark:text-slate-200">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                <span>Need urgent support?</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Call or text <span className="font-mono-tabular font-semibold">988</span> (US/CA) or
                open{' '}
                <button
                  type="button"
                  onClick={() => setActiveView('careplan')}
                  className="text-teal-700 dark:text-teal-400 underline"
                >
                  Care Plan
                </button>{' '}
                for crisis resources.
              </p>
            </div>
          </div>
        </aside>

        {/* Main Viewport */}
        <main className="flex-1 min-w-0">
          {activeView === 'overview' && <OverviewView onSelectView={setActiveView} />}
          {activeView === 'checkin' && <CheckInView />}
          {activeView === 'journal' && <JournalView />}
          {activeView === 'calm' && <CalmNowView />}
          {activeView === 'careplan' && <CarePlanView />}
        </main>
      </div>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-5 px-4 sm:px-8">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>Solace · Personal emotional tracking and grounding companion</span>
          <span>Not a replacement for licensed clinical care or emergency services</span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <WorkspaceShell />
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
