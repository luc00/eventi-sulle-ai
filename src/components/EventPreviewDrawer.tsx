import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  CalendarPlus,
  Check,
  Clock,
  MapPin,
  Share2,
  Users,
  X,
} from 'lucide-react';
import type { AIEvent } from '../types/events';
import {
  buildIcsContent,
  formatCountdown,
  translateCategory,
  translateRegion,
} from '../utils/eventParser';

interface EventPreviewDrawerProps {
  event: AIEvent | null;
  nowMs: number;
  isSaved: boolean;
  onToggleSave: (eventId: string) => void;
  onClose: () => void;
}

export const EventPreviewDrawer: React.FC<EventPreviewDrawerProps> = ({
  event,
  nowMs,
  isSaved,
  onToggleSave,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [event?.id]);

  useEffect(() => {
    if (!event) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [event, onClose]);

  if (!event) return null;

  const countdown = formatCountdown(event.startDateIso, nowMs);
  const formattedFullDate = new Intl.DateTimeFormat('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(event.startDateIso));

  const handleDownloadIcs = () => {
    const ics = buildIcsContent(event);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    const shareText = `${event.title} — ${event.city} (${translateRegion(event.region)})\n${event.ticketUrl}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareText);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F1512]/55"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-event-title"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-lg flex-col justify-between overflow-y-auto border-l border-[#C2D4C9] bg-[#F7FCF9] p-6 shadow-2xl sm:p-8 dark:border-[#26332B] dark:bg-[#141D18]"
      >
        <div className="space-y-6">
          <div className="flex items-start justify-between gap-4 border-b border-[#DCEAE1] pb-4 dark:border-[#243029]">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6B60] dark:text-[#9BB0A3]">
              {event.isNew && (
                <>
                  <span className="font-semibold text-[#2B4234] dark:text-[#B8D4C2]">
                    NUOVO · RILEVATO ORA
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>{translateCategory(event.category)}</span>
              <span aria-hidden="true">·</span>
              <span className={event.priceTier === 'Free' ? 'font-semibold text-[#2E5E42] dark:text-[#8CC8A3]' : ''}>
                {event.priceLabel || (event.priceTier === 'Free' ? 'Gratis' : 'A Pagamento')}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Chiudi anteprima evento"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5A6B60] transition-colors hover:bg-[#E0F2E6] hover:text-[#181E1A] focus-visible:outline-2 focus-visible:outline-[#1B241E] dark:text-[#9BB0A3] dark:hover:bg-[#1F2B24] dark:hover:text-[#E0F2E6]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <h2
            id="drawer-event-title"
            className="font-display text-2xl font-bold leading-snug text-[#141A16] text-balance dark:text-[#F0F7F2]"
          >
            {event.title}
          </h2>

          {/* Countdown Box */}
          <div className="rounded-xl border border-[#C2D4C9] bg-[#E8F4EC] p-4 dark:border-[#26332B] dark:bg-[#0F1512]">
            <div className="flex items-center justify-between text-xs text-[#5A6B60] dark:text-[#9BB0A3]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Clock className="h-3.5 w-3.5 text-[#3B5244] dark:text-[#A6C7B3]" aria-hidden="true" />
                <span>Conto alla rovescia</span>
              </span>
              <span className="capitalize">{formattedFullDate}</span>
            </div>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-[#141A16] dark:text-[#F0F7F2]">
              {countdown.label}
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-display text-xs font-semibold tracking-wide text-[#5A6B60] dark:text-[#9BB0A3]">
              Sintesi Editoriale
            </h3>
            <p className="text-sm leading-relaxed text-[#3B4A40] dark:text-[#C5D6CB]">
              {event.summary}
            </p>
          </div>

          <dl className="divide-y divide-[#DCEAE1] border-y border-[#DCEAE1] text-sm dark:divide-[#243029] dark:border-[#243029]">
            <div className="flex items-center justify-between py-3">
              <dt className="inline-flex items-center gap-2 text-xs text-[#5A6B60] dark:text-[#9BB0A3]">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sede e Area</span>
              </dt>
              <dd className="text-xs font-medium text-[#181E1A] dark:text-[#E6F2EA]">
                {event.city}, {translateRegion(event.region)}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-3">
              <dt className="inline-flex items-center gap-2 text-xs text-[#5A6B60] shrink-0 dark:text-[#9BB0A3]">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Relatori / Host</span>
              </dt>
              <dd className="text-right text-xs font-medium text-[#181E1A] dark:text-[#E6F2EA]">
                {event.speakers.length > 0 ? event.speakers.join(', ') : event.sourceName}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-xs text-[#5A6B60] dark:text-[#9BB0A3]">Fonte rilevamento</dt>
              <dd className="text-xs font-medium text-[#181E1A] dark:text-[#E6F2EA]">
                {event.sourceName}
              </dd>
            </div>
          </dl>

          {/* Secondary Utility Actions */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={handleDownloadIcs}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#C2D4C9] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#2F3D34] transition-colors hover:bg-[#E8F4EC] dark:border-[#2D3B32] dark:bg-[#1B2620] dark:text-[#D3E2D8] dark:hover:bg-[#24322A]"
            >
              <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Esporta .ics</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#C2D4C9] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#2F3D34] transition-colors hover:bg-[#E8F4EC] dark:border-[#2D3B32] dark:bg-[#1B2620] dark:text-[#D3E2D8] dark:hover:bg-[#24322A]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#2E5E42] dark:text-[#8CC8A3]" aria-hidden="true" />
                  <span>Link copiato!</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Condividi</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(event.id)}
              aria-pressed={isSaved}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                isSaved
                  ? 'border-[#8C9E93] bg-[#E0F2E6] text-[#181E1A] dark:border-[#5D7466] dark:bg-[#25362C] dark:text-[#E0F2E6]'
                  : 'border-[#C2D4C9] bg-[#FFFFFF] text-[#2F3D34] hover:bg-[#E8F4EC] dark:border-[#2D3B32] dark:bg-[#1B2620] dark:text-[#D3E2D8] dark:hover:bg-[#24322A]'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
              <span>{isSaved ? 'Salvato' : 'Salva'}</span>
            </button>
          </div>
        </div>

        {/* Primary Ticket CTA */}
        <div className="mt-8 border-t border-[#DCEAE1] pt-5 dark:border-[#243029]">
          <a
            href={event.ticketUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1B241E] px-5 py-3 text-sm font-semibold text-[#F5FBF7] transition-colors hover:bg-[#2C3A31] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B241E] dark:bg-[#E0F2E6] dark:text-[#141A16] dark:hover:bg-[#CCE5D5]"
          >
            <span>Prendi Biglietti</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </aside>
    </div>
  );
};
