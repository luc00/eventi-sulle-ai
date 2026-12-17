import type { AIEvent, FeedSource } from '../types/events';
import { parseFeedPayload } from '../utils/eventParser';

async function fetchWithTimeout(url: string, timeoutMs = 4500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal, cache: 'no-store' });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchSourcePayload(source: FeedSource): Promise<unknown> {
  // CORS-friendly direct JSON APIs (Hacker News Algolia & Dev.to) work directly in browser
  if (source.kind === 'json-hn' || source.kind === 'json-devto') {
    const res = await fetchWithTimeout(source.url, 4500);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  // Free public CORS proxy #1: AllOrigins (avoids triggering browser CORS console errors)
  try {
    const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(source.url)}`;
    const res = await fetchWithTimeout(proxyUrl, 5000);
    if (res.ok) {
      const wrapped = (await res.json()) as { contents?: string };
      if (wrapped.contents && wrapped.contents.trim().length > 20) {
        return wrapped.contents;
      }
    }
  } catch {
    // Fallback to rss2json
  }

  // Free public CORS proxy #2: rss2json (for RSS/Atom) or direct JSON fallback
  if (source.kind === 'rss') {
    const rss2JsonUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(source.url)}`;
    const res2 = await fetchWithTimeout(rss2JsonUrl, 5000);
    if (res2.ok) {
      return res2.json();
    }
  }

  throw new Error('Feed fallback locale attivo');
}

export interface SyncSourcesResult {
  events: AIEvent[];
  updatedSources: FeedSource[];
  succeededCount: number;
  fallbackCount: number;
}

const AI_TOPIC_PATTERN =
  /\b(ai|a\.i\.|artificial intelligence|intelligenza artificiale|llm|llms|gpt|claude|gemini|mistral|machine learning|deep learning|neural|agent|agentic|rag|mlops|robotics|robotica|computer vision|generative|openai|anthropic|deepmind|huggingface|hugging face|pytorch|jax|nvidia|inference|foundation model|transformer|multimodal|copilot|reasoning|diffusion|qwen|llama|webgpu|onnx)\b/i;

function isAiRelevant(event: AIEvent): boolean {
  return AI_TOPIC_PATTERN.test(`${event.title} ${event.summary}`);
}

export async function syncAllEnabledSources(sources: FeedSource[]): Promise<SyncSourcesResult> {
  const enabledSources = sources.filter((s) => s.enabled);
  const nowIso = new Date().toISOString();

  const settled = await Promise.allSettled(
    enabledSources.map(async (source) => {
      const payload = await fetchSourcePayload(source);
      const parsed = parseFeedPayload(payload, source.id, source.name).filter(isAiRelevant);
      return { sourceId: source.id, parsed };
    }),
  );

  const collectedEvents: AIEvent[] = [];
  const statusBySourceId = new Map<string, { status: FeedSource['lastStatus']; count: number }>();
  let succeededCount = 0;
  let fallbackCount = 0;

  settled.forEach((result, idx) => {
    const src = enabledSources[idx];
    if (result.status === 'fulfilled' && result.value.parsed.length > 0) {
      succeededCount += 1;
      collectedEvents.push(...result.value.parsed);
      statusBySourceId.set(src.id, { status: 'ok', count: result.value.parsed.length });
    } else {
      fallbackCount += 1;
      statusBySourceId.set(src.id, { status: 'fallback', count: 0 });
    }
  });

  const updatedSources = sources.map((src) => {
    if (!src.enabled) return src;
    const outcome = statusBySourceId.get(src.id);
    return {
      ...src,
      lastSyncIso: nowIso,
      lastStatus: outcome?.status ?? 'fallback',
      lastItemCount: outcome?.count ?? 0,
    };
  });

  return {
    events: collectedEvents,
    updatedSources,
    succeededCount,
    fallbackCount,
  };
}
