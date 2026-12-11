import type { ViewId } from '../types';

interface TopBarProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
}

const NAV_ITEMS: { id: ViewId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'checkin', label: 'Check-In' },
  { id: 'journal', label: 'Journal' },
  { id: 'calm', label: 'Calm Now' },
  { id: 'careplan', label: 'Care Plan' },
];

export function TopBar({ activeView, onSelectView }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#f6f8f7]/95 dark:bg-[#0b1413]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-12 md:h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onSelectView('overview')}
          className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
        >
          Solace
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`py-1.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 ${
                  isActive
                    ? 'border-teal-700 dark:border-teal-400 text-slate-900 dark:text-white'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => onSelectView('calm')}
            className="px-4 py-2 text-sm font-medium rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            Breathe Now
          </button>
        </div>
      </div>

      <nav
        aria-label="Mobile navigation"
        className="md:hidden flex items-center gap-1 px-4 pb-2 overflow-x-auto border-t border-slate-200/70 dark:border-slate-800/70"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`px-3 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-teal-700/10 dark:bg-teal-400/15 text-teal-800 dark:text-teal-300'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
