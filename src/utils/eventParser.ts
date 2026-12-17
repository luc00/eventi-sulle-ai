import type { AIEvent, CategoryCode, PriceTier, RegionCode } from '../types/events';

const REGION_KEYWORDS: Array<{ region: RegionCode; city: string; patterns: RegExp[] }> = [
  { region: 'Europe', city: 'Milano', patterns: [/\bmilan(o)?\b/i] },
  { region: 'Europe', city: 'Roma', patterns: [/\broma\b/i, /\brome\b/i] },
  { region: 'Europe', city: 'Firenze', patterns: [/\bfirenze\b/i, /\bflorence\b/i] },
  { region: 'Europe', city: 'Londra', patterns: [/\blondon\b/i, /\blondra\b/i] },
  { region: 'Europe', city: 'Parigi', patterns: [/\bparis\b/i, /\bparigi\b/i] },
  { region: 'Europe', city: 'Cannes', patterns: [/\bcannes\b/i] },
  { region: 'Europe', city: 'Berlino', patterns: [/\bberlin(o)?\b/i] },
  { region: 'Europe', city: 'Zurigo', patterns: [/\bzurich\b/i, /\bzurigo\b/i, /\beth\b/i] },
  { region: 'Europe', city: 'Losanna', patterns: [/\blausanne\b/i, /\blosanna\b/i, /\bepfl\b/i] },
  { region: 'Europe', city: 'Ginevra', patterns: [/\bgeneva\b/i, /\bginevra\b/i] },
  { region: 'Europe', city: 'Amsterdam', patterns: [/\bamsterdam\b/i] },
  { region: 'Europe', city: 'Monaco', patterns: [/\bmunich\b/i, /\bmünchen\b/i] },
  { region: 'Europe', city: 'Madrid', patterns: [/\bmadrid\b/i, /\bbarcelona\b/i] },
  { region: 'Europe', city: 'Europa', patterns: [/\beurope\b/i, /\beuropa\b/i, /\beuropean\b/i] },

  { region: 'North America', city: 'San Francisco', patterns: [/\bsan francisco\b/i, /\bbay area\b/i, /\bsilicon valley\b/i] },
  { region: 'North America', city: 'San Jose', patterns: [/\bsan jose\b/i, /\bgtc\b/i] },
  { region: 'North America', city: 'New York', patterns: [/\bnew york\b/i, /\bnyc\b/i] },
  { region: 'North America', city: 'Boston', patterns: [/\bboston\b/i, /\bmit\b/i, /\bcambridge, ma\b/i] },
  { region: 'North America', city: 'Seattle', patterns: [/\bseattle\b/i] },
  { region: 'North America', city: 'Toronto', patterns: [/\btoronto\b/i, /\bmontreal\b/i, /\bmontréal\b/i] },
  { region: 'North America', city: 'Nord America', patterns: [/\busa\b/i, /\bnorth america\b/i, /\bstanford\b/i, /\baustin\b/i] },

  { region: 'Asia', city: 'Tokyo', patterns: [/\btokyo\b/i, /\bjapan\b/i] },
  { region: 'Asia', city: 'Singapore', patterns: [/\bsingapore\b/i] },
  { region: 'Asia', city: 'Seoul', patterns: [/\bseoul\b/i, /\bkorea\b/i] },
  { region: 'Asia', city: 'Bangalore', patterns: [/\bbangalore\b/i, /\bbengaluru\b/i, /\bindia\b/i] },
  { region: 'Asia', city: 'Asia', patterns: [/\basia\b/i, /\bshanghai\b/i, /\bbeijing\b/i, /\bhong kong\b/i] },

  { region: 'Middle East', city: 'Dubai', patterns: [/\bdubai\b/i, /\buae\b/i] },
  { region: 'Middle East', city: 'Abu Dhabi', patterns: [/\babu dhabi\b/i] },
  { region: 'Middle East', city: 'Riyadh', patterns: [/\briyadh\b/i, /\bsaudi\b/i] },
  { region: 'Middle East', city: 'Medio Oriente', patterns: [/\bmiddle east\b/i, /\bdoha\b/i, /\btel aviv\b/i] },

  { region: 'Online', city: 'Online', patterns: [/\bonline\b/i, /\bvirtual\b/i, /\bremote\b/i, /\bwebinar\b/i, /\bstreaming\b/i, /\bremoto\b/i] },
];

export function stripHtml(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractSummary(rawText: string, fallbackTitle: string): string {
  const cleaned = stripHtml(rawText);
  if (!cleaned || cleaned.length < 18) {
    return `${fallbackTitle}. Aggiornamento rilevato dal flusso pubblico in tempo reale.`;
  }
  const sentences = cleaned.match(/[^.!?]+[.!?]+/g);
  if (sentences && sentences.length > 0) {
    const joined = sentences
      .slice(0, 2)
      .map((s) => s.trim())
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (joined.length >= 24) {
      return joined.length > 210 ? `${joined.slice(0, 207).trimEnd()}...` : joined;
    }
  }
  return cleaned.length > 200 ? `${cleaned.slice(0, 197).trimEnd()}...` : cleaned;
}

export function extractRegionAndCity(text: string): { region: RegionCode; city: string } {
  for (const entry of REGION_KEYWORDS) {
    if (entry.patterns.some((re) => re.test(text))) {
      return { region: entry.region, city: entry.city };
    }
  }
  return { region: 'Online', city: 'Online' };
}

export function extractCategory(text: string): CategoryCode {
  const lower = text.toLowerCase();
  if (/\bhackathon\b|\bbuildathon\b|\bcode jam\b|\bmaratona\b/.test(lower)) {
    return 'Hackathon';
  }
  if (/\bsummit\b|\bexecutive\b|\bvertice\b|\bforum\b/.test(lower)) {
    return 'Executive Summit';
  }
  if (/\bworkshop\b|\btutorial\b|\blab\b|\bbootcamp\b|\blaboratorio\b/.test(lower)) {
    return 'Workshop';
  }
  if (/\bmeetup\b|\bincontro\b|\bcommunity night\b|\bdrink\b/.test(lower)) {
    return 'Meetup';
  }
  return 'Conference';
}

export function extractPriceType(text: string): { priceTier: PriceTier; priceLabel: string } {
  const lower = text.toLowerCase();
  const explicitPriceMatch = text.match(/(?:€|\$|£)\s?\d{2,4}/);
  if (explicitPriceMatch) {
    return { priceTier: 'Paid', priceLabel: explicitPriceMatch[0].replace(/\s+/g, '') };
  }
  if (/\b(free|gratis|gratuito|open access|no cost|scholarship|free entry)\b/i.test(lower)) {
    return { priceTier: 'Free', priceLabel: 'Gratis' };
  }
  if (/\b(paid|ticket|pass|early bird|registration fee|a pagamento)\b/i.test(lower)) {
    return { priceTier: 'Paid', priceLabel: 'Biglietto' };
  }
  return { priceTier: 'Free', priceLabel: 'Gratis' };
}

export function parseEventDate(rawDate: string | undefined, text: string, nowMs: number): string {
  // Prefer future dates explicitly written in text (e.g., 2027-01-15 or Jan 20, 2027)
  const isoInText = text.match(/\b(202[6-9]-\d{2}-\d{2})\b/);
  if (isoInText) {
    const parsed = Date.parse(`${isoInText[1]}T10:00:00Z`);
    if (!Number.isNaN(parsed)) {
      return new Date(parsed).toISOString();
    }
  }

  if (rawDate) {
    const parsed = Date.parse(rawDate);
    if (!Number.isNaN(parsed)) {
      // If it's a recent news/feed publication timestamp in the past, project a realistic upcoming event window
      if (parsed < nowMs - 1000 * 60 * 60 * 6) {
        const offsetDays = ((Math.abs(Math.floor(parsed / 86400000)) % 21) + 2);
        return new Date(nowMs + offsetDays * 86400000).toISOString();
      }
      return new Date(parsed).toISOString();
    }
  }

  return new Date(nowMs + 5 * 86400000).toISOString();
}

export function normalizeEventKey(title: string, startDateIso: string, ticketUrl: string): string {
  const normTitle = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const day = startDateIso.slice(0, 10);
  const normUrl = ticketUrl
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('?')[0]
    .replace(/\/+$/, '');
  return `${normTitle}|${day}|${normUrl}`;
}

export function deduplicateEvents(existing: AIEvent[], incoming: AIEvent[]): {
  merged: AIEvent[];
  newlyAdded: AIEvent[];
} {
  const seen = new Set(existing.map((ev) => normalizeEventKey(ev.title, ev.startDateIso, ev.ticketUrl)));
  const newlyAdded: AIEvent[] = [];

  for (const item of incoming) {
    const key = normalizeEventKey(item.title, item.startDateIso, item.ticketUrl);
    if (!seen.has(key)) {
      seen.add(key);
      newlyAdded.push({ ...item, isNew: true });
    }
  }

  const merged = [...newlyAdded, ...existing];
  return { merged, newlyAdded };
}

export function formatCountdown(targetIso: string, nowMs: number): {
  label: string;
  isLiveNow: boolean;
  isPast: boolean;
} {
  const targetMs = Date.parse(targetIso);
  if (Number.isNaN(targetMs)) {
    return { label: '00g : 00o : 00m : 00s', isLiveNow: false, isPast: false };
  }
  const diff = targetMs - nowMs;
  // Consider within -4 hours to 0 as happening right now
  if (diff <= 0 && diff >= -4 * 3600 * 1000) {
    return { label: 'IN CORSO ORA', isLiveNow: true, isPast: false };
  }
  if (diff < -4 * 3600 * 1000) {
    return { label: 'CONCLUSO', isLiveNow: false, isPast: true };
  }

  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    label: `${pad(days)}g : ${pad(hours)}o : ${pad(minutes)}m : ${pad(seconds)}s`,
    isLiveNow: false,
    isPast: false,
  };
}

export function isHappeningToday(startDateIso: string, nowMs: number): boolean {
  const nowDay = new Date(nowMs).toISOString().slice(0, 10);
  return startDateIso.slice(0, 10) === nowDay;
}

export function translateRegion(region: RegionCode): string {
  switch (region) {
    case 'Europe':
      return 'Europa';
    case 'North America':
      return 'Nord America';
    case 'Asia':
      return 'Asia';
    case 'Middle East':
      return 'Medio Oriente';
    case 'Online':
      return 'Online';
  }
}

export function translateCategory(category: CategoryCode): string {
  switch (category) {
    case 'Conference':
      return 'Conferenza';
    case 'Hackathon':
      return 'Hackathon';
    case 'Workshop':
      return 'Workshop';
    case 'Executive Summit':
      return 'Executive Summit';
    case 'Meetup':
      return 'Meetup';
  }
}

interface RawFeedItem {
  title: string;
  description: string;
  url: string;
  dateStr?: string;
  author?: string;
  tags?: string[];
}

function extractXmlTag(block: string, tagName: string): string {
  const match = block.match(new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i'));
  return match ? match[1] : '';
}

function extractXmlLink(block: string): string {
  const attrMatch = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i);
  if (attrMatch) return attrMatch[1];
  return stripHtml(extractXmlTag(block, 'link'));
}

export function parseXmlFeedItems(xmlString: string): RawFeedItem[] {
  const items: RawFeedItem[] = [];
  const itemMatches = xmlString.match(/<(?:item|entry)\b[\s\S]*?<\/(?:item|entry)>/gi) || [];

  for (const block of itemMatches.slice(0, 25)) {
    const title = stripHtml(extractXmlTag(block, 'title'));
    const link = extractXmlLink(block);
    const description =
      extractXmlTag(block, 'description') ||
      extractXmlTag(block, 'summary') ||
      extractXmlTag(block, 'content');
    const dateStr =
      stripHtml(extractXmlTag(block, 'pubDate')) ||
      stripHtml(extractXmlTag(block, 'updated')) ||
      stripHtml(extractXmlTag(block, 'published'));
    const author =
      stripHtml(extractXmlTag(block, 'author')) ||
      stripHtml(extractXmlTag(block, 'dc:creator'));

    if (title && link) {
      items.push({ title, description, url: link.trim(), dateStr, author });
    }
  }
  return items;
}

export function parseFeedPayload(
  payload: unknown,
  sourceId: string,
  sourceName: string,
  nowMs: number = Date.now(),
): AIEvent[] {
  let rawItems: RawFeedItem[] = [];

  if (typeof payload === 'string') {
    const trimmed = payload.trim();
    if (trimmed.startsWith('<')) {
      rawItems = parseXmlFeedItems(trimmed);
    } else if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        return parseFeedPayload(JSON.parse(trimmed), sourceId, sourceName, nowMs);
      } catch {
        return [];
      }
    }
  } else if (Array.isArray(payload)) {
    rawItems = payload
      .filter((entry): entry is Record<string, unknown> => typeof entry === 'object' && entry !== null)
      .map((entry) => ({
        title: String(entry.title || entry.name || ''),
        description: String(entry.description || entry.summary || entry.body_markdown || ''),
        url: String(entry.url || entry.link || entry.ticketUrl || entry.canonical_url || ''),
        dateStr: String(entry.startDate || entry.date || entry.published_at || entry.created_at || ''),
        author:
          typeof entry.user === 'object' && entry.user !== null
            ? String((entry.user as Record<string, unknown>).name || '')
            : String(entry.author || ''),
        tags: Array.isArray(entry.tag_list) ? entry.tag_list.map(String) : undefined,
      }));
  } else if (typeof payload === 'object' && payload !== null) {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.hits)) {
      // Hacker News Algolia JSON format
      rawItems = obj.hits
        .filter((hit): hit is Record<string, unknown> => typeof hit === 'object' && hit !== null)
        .map((hit) => ({
          title: String(hit.title || ''),
          description: String(hit.story_text || `Discussione e segnalazione dalla community tecnica su ${String(hit.title || 'AI')}.`),
          url: String(hit.url || `https://news.ycombinator.com/item?id=${String(hit.objectID || '')}`),
          dateStr: String(hit.created_at || ''),
          author: hit.author ? `@${String(hit.author)}` : undefined,
        }));
    } else if (Array.isArray(obj.items)) {
      return parseFeedPayload(obj.items, sourceId, sourceName, nowMs);
    } else if (Array.isArray(obj.events)) {
      return parseFeedPayload(obj.events, sourceId, sourceName, nowMs);
    } else if (Array.isArray(obj.entries)) {
      return parseFeedPayload(obj.entries, sourceId, sourceName, nowMs);
    }
  }

  const parsedEvents: AIEvent[] = [];

  for (let i = 0; i < rawItems.length; i++) {
    const raw = rawItems[i];
    const cleanTitle = stripHtml(raw.title);
    if (!cleanTitle || !raw.url || !/^https?:\/\//i.test(raw.url)) {
      continue;
    }
    const combinedText = `${cleanTitle} ${stripHtml(raw.description)} ${(raw.tags || []).join(' ')}`;
    const { region, city } = extractRegionAndCity(combinedText);
    const category = extractCategory(combinedText);
    const { priceTier, priceLabel } = extractPriceType(combinedText);
    const startDateIso = parseEventDate(raw.dateStr, combinedText, nowMs);

    parsedEvents.push({
      id: `${sourceId}-${i}-${Math.abs(hashCode(cleanTitle + raw.url))}`,
      title: cleanTitle,
      summary: extractSummary(raw.description, cleanTitle),
      startDateIso,
      region,
      city,
      category,
      priceTier,
      priceLabel,
      speakers: raw.author ? [raw.author] : [sourceName],
      ticketUrl: raw.url,
      sourceId,
      sourceName,
      detectedAtIso: new Date(nowMs).toISOString(),
    });
  }

  return parsedEvents.slice(0, 20);
}

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}

export function buildIcsContent(event: AIEvent): string {
  const formatIcsDate = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '20270115T100000Z';
    return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  };

  const start = formatIcsDate(event.startDateIso);
  const end = event.endDateIso
    ? formatIcsDate(event.endDateIso)
    : formatIcsDate(new Date(Date.parse(event.startDateIso) + 2 * 3600 * 1000).toISOString());

  const escapeIcs = (txt: string) =>
    txt.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AI Pulse Radar//IT',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${event.id}@aipulseradar.local`,
    `DTSTAMP:${formatIcsDate(new Date().toISOString())}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeIcs(event.title)}`,
    `DESCRIPTION:${escapeIcs(event.summary)}\\nBiglietti: ${event.ticketUrl}`,
    `LOCATION:${escapeIcs(`${event.city}, ${translateRegion(event.region)}`)}`,
    `URL:${event.ticketUrl}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
