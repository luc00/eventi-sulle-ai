import React, { useState } from 'react';
import { ArrowUpRight, Bookmark, Calendar, Clock } from 'lucide-react';
import type { AIEvent } from '../types/events';
import { formatCountdown, translateCategory, translateRegion } from '../utils/eventParser';

interface EditorialFeedViewProps {
  events: AIEvent[];
  nowMs: number;
  savedIds: Set<string>;
  onToggleSave: (eventId: string) => void;
  onSelectEvent: (event: AIEvent) => void;
  onResetFilters: () => void;
}

function formatItalianDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Data da confermare';
  return new Intl.DateTimeFormat('it-IT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

function formatShortTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return new Intl.DateTimeFormat('it-IT', {
    day: '2-digit',
    month: 'short',
  }).format(d);
}

const EventImageWithFallback: React.FC<{ src?: string; alt: string; className?: string }> = ({
  src,
  alt,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return null;
  }

  return (
    <div className="aspect-16/9 w-full overflow-hidden border-b border-[#DCEAE1] dark:border-[#26332B]">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    </div>
  );
};

export const EditorialFeedView: React.FC<EditorialFeedViewProps> = ({
  events,
  nowMs,
  savedIds,
  onToggleSave,
  onSelectEvent,
  onResetFilters,
}) => {
  if (events.length === 0) {
    return (
      <div className="rounded-lg border border-[#C2D4C9] bg-[#F7FCF9] p-12 text-center dark:border-[#26332B] dark:bg-[#16201A]">
        <h2 className="font-display text-lg font-semibold text-[#181E1A] dark:text-[#E0F2E6]">
          Nessun evento trovato per i filtri attivi
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#5A6B60] dark:text-[#9BB0A3]">
          Prova a selezionare un’altra area, rimuovi il filtro corrente.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-5 inline-flex items-center rounded-md bg-[#1B241E] px-4 py-2 text-xs font-semibold text-[#F5FBF7] transition-colors hover:bg-[#2C3A31] dark:bg-[#E0F2E6] dark:text-[#141A16] dark:hover:bg-[#CCE5D5]"
        >
          Mostra Tutto il Notiziario
        </button>
      </div>
    );
  }

  const leadEvent = events.find((ev) => Boolean(ev.imageUrl)) ?? events[0];
  const remaining = events.filter((ev) => ev.id !== leadEvent.id);
  const secondaryPair = [
    ...remaining.filter((ev) => Boolean(ev.imageUrl)),
    ...remaining.filter((ev) => !ev.imageUrl),
  ].slice(0, 2);
  const secondaryIds = new Set(secondaryPair.map((ev) => ev.id));

  const wireItems = [...remaining]
    .sort((a, b) => {
      if (Boolean(a.isNew) !== Boolean(b.isNew)) return a.isNew ? -1 : 1;
      return Date.parse(b.detectedAtIso) - Date.parse(a.detectedAtIso);
    })
    .slice(0, 8);

  const archiveGrid = remaining.filter((ev) => !secondaryIds.has(ev.id));

  const renderCardActions = (ev: AIEvent) => {
    const isSaved = savedIds.has(ev.id);
    return (
      <div className="flex items-center justify-between gap-3 pt-3.5 border-t border-[#E2EEE6] dark:border-[#243029]">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(ev.id);
          }}
          aria-pressed={isSaved}
          aria-label={isSaved ? `Rimuovi '${ev.title}' dai salvati` : `Salva '${ev.title}'`}
          className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#1B241E] ${
            isSaved
              ? 'bg-[#E0F2E6] text-[#181E1A] dark:bg-[#233329] dark:text-[#E0F2E6]'
              : 'text-[#526358] hover:bg-[#E8F4EC] hover:text-[#181E1A] dark:text-[#9BB0A3] dark:hover:bg-[#1F2B24] dark:hover:text-[#E0F2E6]'
          }`}
        >
          <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
          <span>{isSaved ? 'Salvato' : 'Salva'}</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectEvent(ev)}
            className="rounded-md px-2.5 py-1 text-xs font-medium text-[#4E5F54] whitespace-nowrap shrink-0 transition-colors hover:bg-[#E8F4EC] hover:text-[#181E1A] focus-visible:outline-2 focus-visible:outline-[#1B241E] dark:text-[#BFD1C6] dark:hover:bg-[#1F2B24] dark:hover:text-[#E0F2E6]"
          >
            Anteprima
          </button>
          <a
            href={ev.ticketUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 rounded-md bg-[#1B241E] px-3 py-1.5 text-xs font-semibold text-[#F5FBF7] whitespace-nowrap shrink-0 transition-colors hover:bg-[#2C3A31] focus-visible:outline-2 focus-visible:outline-[#1B241E] dark:bg-[#E0F2E6] dark:text-[#141A16] dark:hover:bg-[#CCE5D5]"
          >
            <span>Prendi Biglietti</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    );
  };

  const leadCountdown = formatCountdown(leadEvent.startDateIso, nowMs);
  const leadRegionLabel = translateRegion(leadEvent.region);
  const leadLocation =
    leadEvent.city.toLowerCase() === leadRegionLabel.toLowerCase()
      ? leadEvent.city
      : `${leadEvent.city}, ${leadRegionLabel}`;

  return (
    <div className="space-y-10">
      {/* Asymmetric Editorial Grid: 8-Col Primo Piano + 4-Col Ultima Ora Rail */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left 8 Columns: Primo Piano + Secondary Pair */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between border-b-2 border-[#1B241E] pb-2 dark:border-[#A6B7AD]">
            <h2 className="font-display text-sm font-bold tracking-tight text-[#181E1A] dark:text-[#E0F2E6]">
              Primo Piano
            </h2>
            <span className="font-mono text-[11px] tabular-nums text-[#5A6B60] dark:text-[#9BB0A3]">
              {formatItalianDate(leadEvent.startDateIso)}
            </span>
          </div>

          {/* Dominant Lead Story Card */}
          <article className="overflow-hidden rounded-lg border border-[#C2D4C9] bg-[#F7FCF9] dark:border-[#26332B] dark:bg-[#16201A]">
            <EventImageWithFallback
              src={leadEvent.imageUrl}
              alt={leadEvent.title}
            />

            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5A6B60] dark:text-[#9BB0A3]">
                {leadEvent.isNew ? (
                  <span className="font-bold text-[#2B4234] dark:text-[#B8D4C2]">
                    NUOVO · RILEVATO ORA
                  </span>
                ) : (
                  <span className="font-semibold text-[#4A6053] dark:text-[#9BB5A5]">
                    In Evidenza
                  </span>
                )}
                <span aria-hidden="true">·</span>
                <span>{translateCategory(leadEvent.category)}</span>
                <span aria-hidden="true">·</span>
                <span>{leadLocation}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    leadEvent.priceTier === 'Free'
                      ? 'font-semibold text-[#2E5E42] dark:text-[#8CC8A3]'
                      : 'font-medium text-[#3F4F45] dark:text-[#C5D6CB]'
                  }
                >
                  {leadEvent.priceLabel || (leadEvent.priceTier === 'Free' ? 'Gratis' : 'A Pagamento')}
                </span>
              </div>

              <h1 className="font-display text-2xl font-bold leading-tight tracking-tight text-[#141A16] text-balance sm:text-3xl dark:text-[#F0F7F2]">
                <button
                  type="button"
                  onClick={() => onSelectEvent(leadEvent)}
                  className="text-left hover:text-[#4A6355] transition-colors focus-visible:outline-2 focus-visible:outline-[#1B241E] dark:hover:text-[#B8D4C2]"
                >
                  {leadEvent.title}
                </button>
              </h1>

              <p className="text-sm leading-relaxed text-[#4E5F54] line-clamp-2 sm:text-base dark:text-[#AEC0B5]">
                {leadEvent.summary}
              </p>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#5A6B60] dark:text-[#9BB0A3]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#7F8E84] dark:text-[#8CA094]" aria-hidden="true" />
                  <span>{formatItalianDate(leadEvent.startDateIso)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums font-medium text-[#181E1A] dark:text-[#E0F2E6]">
                  <Clock className="h-3.5 w-3.5 text-[#4A6053] dark:text-[#9BB5A5]" aria-hidden="true" />
                  <span>{leadCountdown.label}</span>
                </span>
                {leadEvent.speakers.length > 0 && (
                  <span className="truncate max-w-md">
                    <strong className="font-medium text-[#2F3D34] dark:text-[#D3E2D8]">Relatori:</strong>{' '}
                    {leadEvent.speakers.join(', ')}
                  </span>
                )}
              </div>

              {renderCardActions(leadEvent)}
            </div>
          </article>

          {/* Secondary 2-Column Featured Strip */}
          {secondaryPair.length > 0 && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {secondaryPair.map((ev) => {
                const countdown = formatCountdown(ev.startDateIso, nowMs);
                return (
                  <article
                    key={ev.id}
                    className="flex flex-col justify-between overflow-hidden rounded-lg border border-[#C2D4C9] bg-[#F7FCF9] dark:border-[#26332B] dark:bg-[#16201A]"
                  >
                    <EventImageWithFallback
                      src={ev.imageUrl}
                      alt={ev.title}
                    />
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5A6B60] dark:text-[#9BB0A3]">
                          {ev.isNew && (
                            <>
                              <span className="font-bold text-[#2B4234] dark:text-[#B8D4C2]">
                                NUOVO
                              </span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span>{translateCategory(ev.category)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{ev.city}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              ev.priceTier === 'Free'
                                ? 'font-semibold text-[#2E5E42] dark:text-[#8CC8A3]'
                                : 'font-medium text-[#3F4F45] dark:text-[#C5D6CB]'
                            }
                          >
                            {ev.priceLabel || (ev.priceTier === 'Free' ? 'Gratis' : 'A Pagamento')}
                          </span>
                        </div>

                        <h3 className="font-display text-lg font-semibold leading-snug tracking-tight text-[#141A16] text-balance dark:text-[#F0F7F2]">
                          <button
                            type="button"
                            onClick={() => onSelectEvent(ev)}
                            className="text-left hover:text-[#4A6355] transition-colors focus-visible:outline-2 focus-visible:outline-[#1B241E] dark:hover:text-[#B8D4C2]"
                          >
                            {ev.title}
                          </button>
                        </h3>

                        <p className="text-xs leading-relaxed text-[#4E5F54] line-clamp-2 dark:text-[#AEC0B5]">
                          {ev.summary}
                        </p>

                        <div className="flex items-center justify-between gap-2 pt-1 text-xs text-[#5A6B60] dark:text-[#9BB0A3]">
                          <span>{formatItalianDate(ev.startDateIso)}</span>
                          <span className="font-mono tabular-nums font-medium text-[#2F3D34] dark:text-[#D3E2D8]">
                            {countdown.label}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4">{renderCardActions(ev)}</div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right 4 Columns: "Ultima Ora" Chronological Wire */}
        <aside id="ultima-ora" aria-label="Ultima Ora" className="scroll-mt-16 lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between border-b-2 border-[#7F8E84] pb-2 dark:border-[#6D8275]">
            <h2 className="font-display text-sm font-bold tracking-tight text-[#3B5244] dark:text-[#B8D4C2]">
              Ultima Ora
            </h2>
            <span className="font-mono text-[11px] tabular-nums text-[#5A6B60] dark:text-[#9BB0A3]">
              {wireItems.length} aggiornamenti
            </span>
          </div>

          <div className="divide-y divide-[#DCEAE1] rounded-lg border border-[#C2D4C9] bg-[#F7FCF9] dark:divide-[#243029] dark:border-[#26332B] dark:bg-[#16201A]">
            {wireItems.map((ev) => {
              const isSaved = savedIds.has(ev.id);
              const countdown = formatCountdown(ev.startDateIso, nowMs);
              return (
                <div key={`wire-${ev.id}`} className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#5A6B60] dark:text-[#9BB0A3]">
                    <span className="font-mono tabular-nums">
                      {formatShortTime(ev.startDateIso)} · {countdown.isLiveNow ? 'IN CORSO' : ev.city}
                    </span>
                    <span
                      className={
                        ev.isNew
                          ? 'font-bold text-[#2B4234] dark:text-[#B8D4C2]'
                          : ev.priceTier === 'Free'
                            ? 'font-semibold text-[#2E5E42] dark:text-[#8CC8A3]'
                            : 'text-[#68796E] dark:text-[#8CA094]'
                      }
                    >
                      {ev.isNew ? 'NUOVO' : ev.priceLabel || (ev.priceTier === 'Free' ? 'Gratis' : 'Biglietto')}
                    </span>
                  </div>

                  <h3 className="font-display text-sm font-semibold leading-snug text-[#141A16] dark:text-[#F0F7F2]">
                    <button
                      type="button"
                      onClick={() => onSelectEvent(ev)}
                      className="text-left hover:text-[#4A6355] transition-colors focus-visible:outline-2 focus-visible:outline-[#1B241E] dark:hover:text-[#B8D4C2]"
                    >
                      {ev.title}
                    </button>
                  </h3>

                  <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                    <span className="truncate text-[#5A6B60] dark:text-[#9BB0A3]">
                      {translateCategory(ev.category)} · {translateRegion(ev.region)}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleSave(ev.id)}
                        aria-pressed={isSaved}
                        aria-label={isSaved ? `Rimuovi '${ev.title}' dai salvati` : `Salva '${ev.title}'`}
                        className={`rounded p-1 transition-colors ${
                          isSaved
                            ? 'text-[#181E1A] dark:text-[#E0F2E6]'
                            : 'text-[#7F8E84] hover:text-[#181E1A] dark:hover:text-[#E0F2E6]'
                        }`}
                      >
                        <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
                      </button>
                      <a
                        href={ev.ticketUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#181E1A] hover:underline dark:text-[#B8D4C2]"
                      >
                        Biglietti ↗
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Lower Fold: Full Ordered News & Events Archive Grid */}
      {archiveGrid.length > 0 && (
        <section id="agenda-eventi" aria-label="Notiziario completo" className="scroll-mt-16 space-y-5">
          <div className="flex items-center justify-between border-b-2 border-[#1B241E] pb-2 dark:border-[#A6B7AD]">
            <h2 className="font-display text-sm font-bold tracking-tight text-[#181E1A] dark:text-[#E0F2E6]">
              Tutte le Notizie e gli Eventi AI
            </h2>
            <span className="font-mono text-[11px] tabular-nums text-[#5A6B60] dark:text-[#9BB0A3]">
              {archiveGrid.length} elementi in archivio
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {archiveGrid.map((ev) => {
              const countdown = formatCountdown(ev.startDateIso, nowMs);
              return (
                <article
                  key={ev.id}
                  className="flex flex-col justify-between rounded-lg border border-[#C2D4C9] bg-[#F7FCF9] p-5 transition-colors hover:border-[#8C9E93] dark:border-[#26332B] dark:bg-[#16201A] dark:hover:border-[#42574A]"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5A6B60] dark:text-[#9BB0A3]">
                      {ev.isNew && (
                        <>
                          <span className="font-bold text-[#2B4234] dark:text-[#B8D4C2]">
                            NUOVO
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span>{translateCategory(ev.category)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ev.city}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          ev.priceTier === 'Free'
                            ? 'font-semibold text-[#2E5E42] dark:text-[#8CC8A3]'
                            : 'font-medium text-[#3F4F45] dark:text-[#C5D6CB]'
                        }
                      >
                        {ev.priceLabel || (ev.priceTier === 'Free' ? 'Gratis' : 'A Pagamento')}
                      </span>
                    </div>

                    <h3 className="font-display text-base font-semibold leading-snug tracking-tight text-[#141A16] text-balance dark:text-[#F0F7F2]">
                      <button
                        type="button"
                        onClick={() => onSelectEvent(ev)}
                        className="text-left hover:text-[#4A6355] transition-colors focus-visible:outline-2 focus-visible:outline-[#1B241E] dark:hover:text-[#B8D4C2]"
                      >
                        {ev.title}
                      </button>
                    </h3>

                    <p className="text-xs leading-relaxed text-[#4E5F54] line-clamp-2 dark:text-[#AEC0B5]">
                      {ev.summary}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1 text-xs text-[#5A6B60] dark:text-[#9BB0A3]">
                      <span>{formatItalianDate(ev.startDateIso)}</span>
                      <span className="font-mono tabular-nums font-medium text-[#2F3D34] dark:text-[#D3E2D8]">
                        {countdown.label}
                      </span>
                    </div>

                    {ev.speakers.length > 0 && (
                      <p className="text-xs text-[#68796E] truncate dark:text-[#8CA094]">
                        {ev.speakers.join(', ')}
                      </p>
                    )}
                  </div>

                  <div className="mt-4">{renderCardActions(ev)}</div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
