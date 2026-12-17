import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildIcsContent,
  deduplicateEvents,
  extractCategory,
  extractPriceType,
  extractRegionAndCity,
  extractSummary,
  formatCountdown,
  parseFeedPayload,
} from './eventParser';
import type { AIEvent } from '../types/events';

const FIXED_NOW = Date.parse('2026-12-16T12:00:00Z');

test('extractRegionAndCity identifies cities and fallback Online correctly', () => {
  assert.deepEqual(extractRegionAndCity('AI Hardware Summit in Milano'), {
    region: 'Europe',
    city: 'Milano',
  });
  assert.deepEqual(extractRegionAndCity('Bay Area San Francisco Kernel Meetup'), {
    region: 'North America',
    city: 'San Francisco',
  });
  assert.deepEqual(extractRegionAndCity('Tokyo Multimodal Edge Day'), {
    region: 'Asia',
    city: 'Tokyo',
  });
  assert.deepEqual(extractRegionAndCity('Dubai Enterprise AI Forum'), {
    region: 'Middle East',
    city: 'Dubai',
  });
  assert.deepEqual(extractRegionAndCity('Generic Research Note'), {
    region: 'Online',
    city: 'Online',
  });
});

test('extractCategory & extractPriceType classify events accurately', () => {
  assert.equal(extractCategory('Global Agents Hackathon 2027'), 'Hackathon');
  assert.equal(extractCategory('C-Suite Sovereign AI Executive Summit'), 'Executive Summit');
  assert.equal(extractCategory('Hands-on WebGPU Workshop'), 'Workshop');
  assert.equal(extractCategory('Evening AI Founders Meetup'), 'Meetup');
  assert.equal(extractCategory('Annual NeurIPS Track Symposium'), 'Conference');

  assert.deepEqual(extractPriceType('Free entry for open-source contributors'), {
    priceTier: 'Free',
    priceLabel: 'Gratis',
  });
  assert.deepEqual(extractPriceType('Early bird pass €290 available now'), {
    priceTier: 'Paid',
    priceLabel: '€290',
  });
});

test('extractSummary strips HTML and limits to clean editorial sentences', () => {
  const html =
    '<p>First sentence on <strong>AI agents</strong>. Second sentence on local inference! Third sentence should be excluded.</p>';
  assert.equal(
    extractSummary(html, 'Fallback'),
    'First sentence on AI agents. Second sentence on local inference!',
  );
});

test('parseFeedPayload handles RSS XML and HN JSON formats', () => {
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0"><channel>
      <item>
        <title>London Open Weights Hackathon 2027-01-20</title>
        <link>https://example.org/london-hack</link>
        <description><![CDATA[Join engineers in London for a free weekend hackathon on open AI models.]]></description>
        <pubDate>Wed, 16 Dec 2026 10:00:00 GMT</pubDate>
      </item>
    </channel></rss>`;

  const rssEvents = parseFeedPayload(rss, 'rss-test', 'RSS Test', FIXED_NOW);
  assert.equal(rssEvents.length, 1);
  assert.equal(rssEvents[0].region, 'Europe');
  assert.equal(rssEvents[0].city, 'Londra');
  assert.equal(rssEvents[0].category, 'Hackathon');
  assert.equal(rssEvents[0].priceTier, 'Free');
  assert.equal(rssEvents[0].startDateIso, '2027-01-20T10:00:00.000Z');

  const hnJson = {
    hits: [
      {
        objectID: '9981',
        title: 'San Francisco Inference Workshop ($150)',
        url: 'https://example.com/sf-workshop',
        created_at: '2026-12-20T18:00:00Z',
        author: 'alice',
      },
    ],
  };

  const hnEvents = parseFeedPayload(hnJson, 'hn-test', 'HN Test', FIXED_NOW);
  assert.equal(hnEvents.length, 1);
  assert.equal(hnEvents[0].region, 'North America');
  assert.equal(hnEvents[0].category, 'Workshop');
  assert.equal(hnEvents[0].priceTier, 'Paid');
  assert.equal(hnEvents[0].priceLabel, '$150');
});

test('deduplicateEvents prevents duplicate title+date+url and flags new events', () => {
  const baseEvent: AIEvent = {
    id: '1',
    title: 'Milano AI Summit!',
    summary: 'Summary here.',
    startDateIso: '2027-01-15T10:00:00Z',
    region: 'Europe',
    city: 'Milano',
    category: 'Conference',
    priceTier: 'Free',
    speakers: ['Redazione'],
    ticketUrl: 'https://www.example.com/tickets/?utm=1',
    sourceId: 's1',
    sourceName: 'S1',
    detectedAtIso: '2026-12-16T00:00:00Z',
  };

  const duplicate: AIEvent = {
    ...baseEvent,
    id: '2',
    title: 'milano ai summit',
    ticketUrl: 'http://example.com/tickets',
  };

  const fresh: AIEvent = {
    ...baseEvent,
    id: '3',
    title: 'Tokyo Robotics Day',
    ticketUrl: 'https://example.com/tokyo',
  };

  const { merged, newlyAdded } = deduplicateEvents([baseEvent], [duplicate, fresh]);
  assert.equal(newlyAdded.length, 1);
  assert.equal(newlyAdded[0].id, '3');
  assert.equal(newlyAdded[0].isNew, true);
  assert.equal(merged.length, 2);
});

test('formatCountdown computes DD:HH:MM:SS and live state cleanly', () => {
  const future = new Date(FIXED_NOW + (2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000).toISOString();
  const res = formatCountdown(future, FIXED_NOW);
  assert.equal(res.label, '02g : 03o : 04m : 05s');
  assert.equal(res.isLiveNow, false);

  const live = new Date(FIXED_NOW - 30 * 60 * 1000).toISOString();
  assert.equal(formatCountdown(live, FIXED_NOW).isLiveNow, true);
});

test('buildIcsContent produces valid RFC 5545 calendar payload', () => {
  const ev: AIEvent = {
    id: 'ev-ics',
    title: 'Zurich AI Lab Day',
    summary: 'Technical session.',
    startDateIso: '2027-01-10T09:00:00Z',
    region: 'Europe',
    city: 'Zurigo',
    category: 'Workshop',
    priceTier: 'Free',
    speakers: ['ETH'],
    ticketUrl: 'https://ai.ethz.ch',
    sourceId: 'seed',
    sourceName: 'Seed',
    detectedAtIso: '2026-12-16T00:00:00Z',
  };
  const ics = buildIcsContent(ev);
  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /SUMMARY:Zurich AI Lab Day/);
  assert.match(ics, /LOCATION:Zurigo\\, Europa/);
  assert.match(ics, /END:VCALENDAR/);
});
