export type RegionCode = 'Europe' | 'North America' | 'Asia' | 'Middle East' | 'Online';

export type CategoryCode =
  | 'Conference'
  | 'Hackathon'
  | 'Workshop'
  | 'Executive Summit'
  | 'Meetup';

export type PriceTier = 'Free' | 'Paid';

export type SmartFilterKey =
  | 'all'
  | 'today'
  | 'free'
  | 'Europe'
  | 'North America'
  | 'Online'
  | 'saved';

export interface AIEvent {
  id: string;
  title: string;
  summary: string;
  startDateIso: string;
  endDateIso?: string;
  region: RegionCode;
  city: string;
  category: CategoryCode;
  priceTier: PriceTier;
  priceLabel?: string;
  speakers: string[];
  ticketUrl: string;
  sourceId: string;
  sourceName: string;
  detectedAtIso: string;
  isNew?: boolean;
  isFeatured?: boolean;
  imageUrl?: string;
}

export interface FeedSource {
  id: string;
  name: string;
  url: string;
  kind: 'json-hn' | 'json-devto' | 'rss' | 'json-generic';
  enabled: boolean;
  isCustom?: boolean;
  lastSyncIso?: string;
  lastStatus?: 'idle' | 'ok' | 'fallback' | 'error';
  lastItemCount?: number;
}

export interface SyncToast {
  id: string;
  message: string;
  detail?: string;
  tone: 'info' | 'success' | 'warning';
}
