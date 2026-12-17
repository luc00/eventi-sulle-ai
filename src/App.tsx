import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_FEED_SOURCES, SEED_EVENTS } from './data/seedEvents';
import type {
  AIEvent,
  FeedSource,
  SmartFilterKey,
} from './types/events';
import { deduplicateEvents, isHappeningToday } from './utils/eventParser';
import { syncAllEnabledSources } from './services/liveSync';
import { TopBar } from './components/TopBar';
import { PulseToolbar } from './components/PulseToolbar';
import { EditorialFeedView } from './components/EditorialFeedView';
import { EventPreviewDrawer } from './components/EventPreviewDrawer';
import { CommandPaletteModal } from './components/CommandPaletteModal';

const STORAGE_KEYS = {
  events: 'ai_pulse_radar_events_v2',
  saved: 'ai_pulse_radar_saved_v1',
  sources: 'ai_pulse_radar_sources_v2',
  theme: 'ai_pulse_radar_theme_v1',
};

const SILENT_SYNC_INTERVAL_MS = 15_000;
const FOCUS_SYNC_COOLDOWN_MS = 5_000;
const NEW_BADGE_TTL_MS = 6 * 3600 * 1000;

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function expireStaleNewFlags(list: AIEvent[], now: number): AIEvent[] {
  return list.map((ev) => {
    if (!ev.isNew) return ev;
    const detected = Date.parse(ev.detectedAtIso);
    if (!Number.isNaN(detected) && now - detected > NEW_BADGE_TTL_MS) {
      return { ...ev, isNew: false };
    }
    return ev;
  });
}

export default function App() {
  const [events, setEvents] = useState<AIEvent[]>(() => {
    const stored = loadStorage<AIEvent[]>(STORAGE_KEYS.events, []);
    if (stored.length === 0) return SEED_EVENTS;
    const cleaned = expireStaleNewFlags(stored, Date.now());
    const { merged } = deduplicateEvents(cleaned, SEED_EVENTS);
    return merged.map((ev) =>
      cleaned.some((s) => s.id === ev.id) ? ev : { ...ev, isNew: false },
    );
  });

  const [savedIdsArray, setSavedIdsArray] = useState<string[]>(() =>
    loadStorage<string[]>(STORAGE_KEYS.saved, []),
  );

  const [sources, setSources] = useState<FeedSource[]>(() => {
    const stored = loadStorage<FeedSource[]>(STORAGE_KEYS.sources, []);
    return stored.length > 0 ? stored : DEFAULT_FEED_SOURCES;
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    loadStorage<'light' | 'dark'>(STORAGE_KEYS.theme, 'light'),
  );

  const [activeFilter, setActiveFilter] = useState<SmartFilterKey>('all');
  const [selectedEvent, setSelectedEvent] = useState<AIEvent | null>(null);
  const [isCommandOpen, setIsCommandOpen] = useState(false);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const isSyncingRef = useRef(false);
  const lastSyncAtRef = useRef(0);
  const sourcesRef = useRef(sources);
  sourcesRef.current = sources;

  const savedIds = useMemo(() => new Set(savedIdsArray), [savedIdsArray]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(events.slice(0, 200)));
    } catch {
      // Ignore quota errors
    }
  }, [events]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(savedIdsArray));
    } catch {
      // Ignore quota errors
    }
  }, [savedIdsArray]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.sources, JSON.stringify(sources));
    } catch {
      // Ignore quota errors
    }
  }, [sources]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
    } catch {
      // Ignore
    }
  }, [theme]);

  const runSilentSync = useCallback(async (respectCooldown = false) => {
    const now = Date.now();
    if (isSyncingRef.current) return;
    if (respectCooldown && now - lastSyncAtRef.current < FOCUS_SYNC_COOLDOWN_MS) return;

    isSyncingRef.current = true;
    lastSyncAtRef.current = now;

    try {
      const result = await syncAllEnabledSources(sourcesRef.current);
      setSources(result.updatedSources);

      if (result.events.length > 0) {
        setEvents((prevEvents) => {
          const refreshed = expireStaleNewFlags(prevEvents, Date.now());
          const { merged } = deduplicateEvents(refreshed, result.events);
          return merged;
        });
      }
    } catch {
      // Silent background fallback
    } finally {
      isSyncingRef.current = false;
    }
  }, []);

  useEffect(() => {
    const tickTimer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    // Sync immediately on mount, then continuously every 15s
    void runSilentSync(false);

    const syncTimer = window.setInterval(() => {
      void runSilentSync(false);
    }, SILENT_SYNC_INTERVAL_MS);

    const handleVisibleOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void runSilentSync(true);
      }
    };

    const handleOnline = () => {
      void runSilentSync(false);
    };

    const handleCrossTabStorage = (e: StorageEvent) => {
      if (!e.newValue) return;
      try {
        if (e.key === STORAGE_KEYS.events) {
          const incoming = JSON.parse(e.newValue) as AIEvent[];
          if (Array.isArray(incoming) && incoming.length > 0) {
            setEvents(incoming);
          }
        } else if (e.key === STORAGE_KEYS.saved) {
          const incoming = JSON.parse(e.newValue) as string[];
          if (Array.isArray(incoming)) {
            setSavedIdsArray(incoming);
          }
        } else if (e.key === STORAGE_KEYS.theme) {
          const incoming = JSON.parse(e.newValue) as 'light' | 'dark';
          if (incoming === 'light' || incoming === 'dark') {
            setTheme(incoming);
          }
        }
      } catch {
        // Ignore malformed storage payload
      }
    };

    document.addEventListener('visibilitychange', handleVisibleOrFocus);
    window.addEventListener('focus', handleVisibleOrFocus);
    window.addEventListener('online', handleOnline);
    window.addEventListener('storage', handleCrossTabStorage);

    return () => {
      window.clearInterval(tickTimer);
      window.clearInterval(syncTimer);
      document.removeEventListener('visibilitychange', handleVisibleOrFocus);
      window.removeEventListener('focus', handleVisibleOrFocus);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('storage', handleCrossTabStorage);
    };
  }, [runSilentSync]);

  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  const handleToggleSave = useCallback((eventId: string) => {
    setSavedIdsArray((prev) =>
      prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId],
    );
  }, []);

  const filterCounts = useMemo<Record<SmartFilterKey, number>>(() => {
    return {
      all: events.length,
      today: events.filter((e) => isHappeningToday(e.startDateIso, nowMs)).length,
      free: events.filter((e) => e.priceTier === 'Free').length,
      Europe: events.filter((e) => e.region === 'Europe').length,
      'North America': events.filter((e) => e.region === 'North America').length,
      Online: events.filter((e) => e.region === 'Online').length,
      saved: events.filter((e) => savedIds.has(e.id)).length,
    };
  }, [events, nowMs, savedIds]);

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      switch (activeFilter) {
        case 'all':
          return true;
        case 'today':
          return isHappeningToday(ev.startDateIso, nowMs);
        case 'free':
          return ev.priceTier === 'Free';
        case 'Europe':
        case 'North America':
        case 'Online':
          return ev.region === activeFilter;
        case 'saved':
          return savedIds.has(ev.id);
      }
    });
  }, [events, activeFilter, nowMs, savedIds]);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#E0F2E6] text-[#181E1A] dark:bg-[#0F1512] dark:text-[#E6F2EA]">
      <TopBar />

      <PulseToolbar
        activeFilter={activeFilter}
        onSelectFilter={setActiveFilter}
        filterCounts={filterCounts}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onOpenCommandBar={() => setIsCommandOpen(true)}
        totalEventsCount={events.length}
      />

      <main id="notiziario" className="scroll-mt-16 mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <section
          aria-label="A cosa serve questo sito"
          className="mb-6 rounded-lg border border-[#C2D4C9] bg-[#F7FCF9] px-5 py-4 dark:border-[#26332B] dark:bg-[#16201A]"
        >
          <h2 className="font-display text-sm font-bold text-[#181E1A] dark:text-[#E0F2E6]">
            A cosa serve questo sito
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[#4E5F54] dark:text-[#B3C5BA]">
            Questo notiziario raccoglie e aggiorna automaticamente in tempo reale conferenze, summit, hackathon, workshop e notizie dal web sull’Intelligenza Artificiale in Italia, nel mondo e online, permettendoti di filtrare per area o accesso gratuito, salvare gli appuntamenti ed esportarli o aprire subito i biglietti ufficiali.
          </p>
        </section>

        <EditorialFeedView
          events={filteredEvents}
          nowMs={nowMs}
          savedIds={savedIds}
          onToggleSave={handleToggleSave}
          onSelectEvent={setSelectedEvent}
          onResetFilters={() => setActiveFilter('all')}
        />
      </main>

      <footer className="border-t border-[#C2D4C9] bg-[#F5FBF7] py-5 text-xs text-[#5A6B60] dark:border-[#26332B] dark:bg-[#121A15] dark:text-[#8FA397]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 sm:flex-row sm:items-center sm:px-6">
          <span>Notiziario AI globale · Aggiornamento automatico nel browser</span>
          <button
            type="button"
            onClick={() => setIsCommandOpen(true)}
            className="hover:text-[#181E1A] dark:hover:text-[#E0F2E6]"
          >
            Cerca (⌘K)
          </button>
        </div>
      </footer>

      <EventPreviewDrawer
        event={selectedEvent}
        nowMs={nowMs}
        isSaved={selectedEvent ? savedIds.has(selectedEvent.id) : false}
        onToggleSave={handleToggleSave}
        onClose={() => setSelectedEvent(null)}
      />

      <CommandPaletteModal
        isOpen={isCommandOpen}
        events={events}
        onClose={() => setIsCommandOpen(false)}
        onSelectEvent={setSelectedEvent}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      />
    </div>
  );
}
