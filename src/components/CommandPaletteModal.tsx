import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, SunMoon, X } from 'lucide-react';
import type { AIEvent } from '../types/events';
import { translateCategory, translateRegion } from '../utils/eventParser';

interface CommandPaletteModalProps {
  isOpen: boolean;
  events: AIEvent[];
  onClose: () => void;
  onSelectEvent: (event: AIEvent) => void;
  onToggleTheme: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  events,
  onClose,
  onSelectEvent,
  onToggleTheme,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const matchingEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return events.slice(0, 6);
    return events
      .filter((ev) => {
        const hay = `${ev.title} ${ev.city} ${translateRegion(ev.region)} ${translateCategory(ev.category)} ${ev.speakers.join(' ')} ${ev.summary}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 8);
  }, [events, query]);

  const quickCommands = useMemo(
    () => [
      { id: 'cmd-theme', label: 'Cambia Tema Chiaro / Scuro', icon: SunMoon, action: onToggleTheme },
    ],
    [onToggleTheme],
  );

  const filteredCommands = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return quickCommands;
    return quickCommands.filter((c) => c.label.toLowerCase().includes(q));
  }, [quickCommands, query]);

  const totalItems = matchingEvents.length + filteredCommands.length;

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (totalItems > 0 ? (prev + 1) % totalItems : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (totalItems > 0 ? (prev - 1 + totalItems) % totalItems : 0));
      } else if (e.key === 'Enter' && totalItems > 0) {
        e.preventDefault();
        if (activeIndex < matchingEvents.length) {
          onSelectEvent(matchingEvents[activeIndex]);
          onClose();
        } else {
          const cmd = filteredCommands[activeIndex - matchingEvents.length];
          if (cmd) {
            cmd.action();
            onClose();
          }
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, totalItems, activeIndex, matchingEvents, filteredCommands, onSelectEvent, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#0F1512]/55 px-4 pt-16 sm:pt-24"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Barra di comando rapida"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-xl border border-[#C2D4C9] bg-[#F7FCF9] shadow-2xl dark:border-[#26332B] dark:bg-[#141D18]"
      >
        <div className="flex items-center gap-3 border-b border-[#DCEAE1] px-4 py-3 dark:border-[#243029]">
          <Search className="h-4 w-4 text-[#7F8E84] shrink-0 dark:text-[#8CA094]" aria-hidden="true" />
          <label htmlFor="cmd-search-input" className="sr-only">
            Cerca eventi o comandi
          </label>
          <input
            ref={inputRef}
            id="cmd-search-input"
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Cerca notizie, città, relatori..."
            className="w-full bg-transparent text-sm text-[#181E1A] placeholder:text-[#7F8E84] focus:outline-none dark:text-[#E6F2EA] dark:placeholder:text-[#6D8275]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi ricerca"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#6D7E73] hover:bg-[#E0F2E6] hover:text-[#181E1A] dark:hover:bg-[#1F2B24] dark:hover:text-[#E0F2E6]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-3">
          {matchingEvents.length > 0 && (
            <div>
              <p className="px-3 py-1 text-[11px] font-semibold text-[#68796E] dark:text-[#8CA094]">
                Notiziario ({matchingEvents.length})
              </p>
              <div className="space-y-0.5">
                {matchingEvents.map((ev, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => {
                        onSelectEvent(ev);
                        onClose();
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                        isActive
                          ? 'bg-[#E0F2E6] text-[#141A16] dark:bg-[#24332A] dark:text-[#E0F2E6]'
                          : 'text-[#2F3D34] hover:bg-[#E8F4EC] dark:text-[#C5D6CB] dark:hover:bg-[#1B2620]'
                      }`}
                    >
                      <span className="truncate font-medium">{ev.title}</span>
                      <span className="shrink-0 text-[11px] text-[#5A6B60] dark:text-[#9BB0A3]">
                        {ev.city} · {ev.priceLabel || (ev.priceTier === 'Free' ? 'Gratis' : 'A Pagamento')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {filteredCommands.length > 0 && (
            <div>
              <p className="px-3 py-1 text-[11px] font-semibold text-[#68796E] dark:text-[#8CA094]">
                Azioni
              </p>
              <div className="space-y-0.5">
                {filteredCommands.map((cmd, idx) => {
                  const globalIdx = matchingEvents.length + idx;
                  const isActive = globalIdx === activeIndex;
                  const Icon = cmd.icon;
                  return (
                    <button
                      key={cmd.id}
                      type="button"
                      onClick={() => {
                        cmd.action();
                        onClose();
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                        isActive
                          ? 'bg-[#E0F2E6] text-[#141A16] dark:bg-[#24332A] dark:text-[#E0F2E6]'
                          : 'text-[#2F3D34] hover:bg-[#E8F4EC] dark:text-[#C5D6CB] dark:hover:bg-[#1B2620]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 text-[#6D7E73] shrink-0 dark:text-[#8CA094]" aria-hidden="true" />
                      <span>{cmd.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {totalItems === 0 && (
            <div className="py-8 text-center text-xs text-[#5A6B60] dark:text-[#9BB0A3]">
              Nessun risultato per "{query}".
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
