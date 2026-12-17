import React from 'react';
import { Moon, Search, Sun } from 'lucide-react';
import type { SmartFilterKey } from '../types/events';

interface PulseToolbarProps {
  activeFilter: SmartFilterKey;
  onSelectFilter: (filter: SmartFilterKey) => void;
  filterCounts: Record<SmartFilterKey, number>;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenCommandBar: () => void;
  totalEventsCount: number;
}

const FILTER_OPTIONS: Array<{ key: SmartFilterKey; label: string }> = [
  { key: 'all', label: 'Tutti' },
  { key: 'today', label: 'Oggi' },
  { key: 'free', label: 'Gratis' },
  { key: 'Europe', label: 'Europa' },
  { key: 'North America', label: 'Nord America' },
  { key: 'Online', label: 'Online' },
  { key: 'saved', label: 'Salvati' },
];

export const PulseToolbar: React.FC<PulseToolbarProps> = ({
  activeFilter,
  onSelectFilter,
  filterCounts,
  theme,
  onToggleTheme,
  onOpenCommandBar,
  totalEventsCount,
}) => {
  return (
    <section
      aria-label="Barra di controllo e filtri"
      className="border-b border-[#C2D4C9] bg-[#F5FBF7] dark:border-[#26332B] dark:bg-[#141D18]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Row 1: Live strip & Search */}
        <div className="flex flex-col gap-3 border-b border-[#DCEAE1] py-3 md:flex-row md:items-center md:justify-between dark:border-[#222E27]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#4E5F54] dark:text-[#B3C5BA]">
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#5A7D68] opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#3A5A46] dark:bg-[#8FB39D]" />
            </span>
            <span className="font-bold tracking-tight text-[#2B4234] whitespace-nowrap dark:text-[#B8D4C2]">
              In Diretta
            </span>
            <span aria-hidden="true" className="text-[#A6B7AD] dark:text-[#3E5045]">·</span>
            <span className="tabular-nums whitespace-nowrap text-[#5A6B60] dark:text-[#9BB0A3]">
              {totalEventsCount} notizie ed eventi
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenCommandBar}
              className="inline-flex flex-1 md:flex-none items-center justify-between gap-4 rounded-md border border-[#C2D4C9] bg-[#E8F4EC] px-3 py-1.5 text-xs text-[#3E4F44] whitespace-nowrap shrink-0 transition-colors hover:border-[#7F8E84] hover:text-[#181E1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B241E] dark:border-[#2D3B32] dark:bg-[#1B2620] dark:text-[#BFD1C6] dark:hover:border-[#4D6355] dark:hover:text-[#E0F2E6]"
              aria-label="Apri ricerca rapida"
            >
              <span className="inline-flex items-center gap-1.5">
                <Search className="h-3.5 w-3.5 text-[#6D7E73] dark:text-[#8CA094]" aria-hidden="true" />
                <span>Cerca nel notiziario...</span>
              </span>
              <kbd className="hidden sm:inline-block rounded border border-[#C2D4C9] bg-[#F7FCF9] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#5A6B60] dark:border-[#34453A] dark:bg-[#111814] dark:text-[#9BB0A3]">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Attiva tema chiaro' : 'Attiva tema scuro'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#C2D4C9] bg-[#F7FCF9] text-[#181E1A] shrink-0 transition-colors hover:bg-[#E0F2E6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B241E] dark:border-[#2D3B32] dark:bg-[#1B2620] dark:text-[#E0F2E6] dark:hover:bg-[#24322A]"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Row 2: Category Filter Ribbon */}
        <div
          role="group"
          aria-label="Filtri rapidi"
          className="flex items-center gap-1 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {FILTER_OPTIONS.map((opt) => {
            const isActive = activeFilter === opt.key;
            const count = filterCounts[opt.key] ?? 0;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => onSelectFilter(opt.key)}
                aria-pressed={isActive}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#1B241E] ${
                  isActive
                    ? 'bg-[#1B241E] text-[#F5FBF7] dark:bg-[#E0F2E6] dark:text-[#141A16]'
                    : 'text-[#4B5C51] hover:bg-[#E0F2E6] hover:text-[#181E1A] dark:text-[#B5C7BC] dark:hover:bg-[#1D2922] dark:hover:text-[#E0F2E6]'
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isActive
                      ? 'text-[#B8CBC0] dark:text-[#4A5E52]'
                      : 'text-[#7F8E84] dark:text-[#6D8275]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
