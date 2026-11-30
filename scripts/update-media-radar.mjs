import { pathToFileURL } from 'node:url';

export const TRENDS_FEED = 'https://trends.google.com/trending/rss?geo=AR';

export function decodeXml(value = '') {
  return String(value)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#([0-9]+);/g, (_, code) => String.fromCodePoint(parseInt(code, 10)))
    .replace(/&nbsp;/gi, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/\s+/g, ' ').trim();
}

function tag(block, name) {
  const expression = '<(?:(?:[\w.-]+):)?' + name + '\b[^>]*>([\s\S]*?)<\/(?:(?:[\w.-]+):)?' + name + '\s*>';
  return decodeXml(block.match(new RegExp(expression, 'i'))?.[1] || '');
}

function parseTraffic(value) {
  const normalized = String(value).trim().toUpperCase().replace(/\+/g, '').replace(/,/g, '');
  const match = normalized.match(/^([\d.]+)\s*([KMB])?$/);
  if (!match) return 0;
  const multiplier = match[2] === 'M' ? 1_000_000 : match[2] === 'K' ? 1_000 : match[2] === 'B' ? 1_000_000_000 : 1;
  return Math.round(Number(match[1]) * multiplier);
}

export function parseTrendsFeed(xml) {
  const items = [...String(xml).matchAll(/<(?:[\w.-]+:)?item\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?item\s*>/gi)];
  const unique = new Set();
  return items.map(match => ({
    term: tag(match[1], 'title'),
    volume: parseTraffic(tag(match[1], 'approx_traffic'))
  })).filter(item => {
    const key = item.term.toLocaleLowerCase('es-AR');
    if (!item.term || item.volume <= 0 || unique.has(key)) return false;
    unique.add(key);
    return true;
  });
}

export function rankTrends(current, previous = {}, observedAt = new Date()) {
  const now = observedAt instanceof Date ? observedAt : new Date(observedAt);
  const trends = current.map(item => {
    const old = previous[item.term.toLocaleLowerCase('es-AR')];
    const elapsedHours = old ? (now.getTime() - Date.parse(old.observedAt)) / 3600000 : 0;
    const growthPct = old && elapsedHours > 0 && elapsedHours <= 48
      ? Math.round(((item.volume - old.volume) / Math.max(old.volume, 1)) * 100)
      : null;
    const growthFactor = growthPct === null ? 1 : Math.max(0.5, Math.min(3, 1 + growthPct / 100));
    return { term: item.term, volume: item.volume, growthPct, rankScore: item.volume * growthFactor };
  });
  return trends.sort((a, b) => b.rankScore - a.rankScore || b.volume - a.volume ||
    (b.growthPct ?? -Infinity) - (a.growthPct ?? -Infinity)).slice(0, 20);
}

async function supabaseRequest(path, options = {}) {
  const url = process.env.SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) throw new Error('Faltan los secretos SUPABASE_URL o SUPABASE_SECRET_KEY en GitHub Actions.');
  const response = await fetch(new URL('/rest/v1/' + path, url), {
    ...options,
    headers: {
      apikey: secret,
      Authorization: 'Bearer ' + secret,
      'Content-Type': 'application/json',
      ...options.headers
    },
    signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) throw new Error('Supabase respondió HTTP ' + response.status + ': ' + (await response.text()).slice(0, 400));
  if (response.status === 204) return null;
  return response.json();
}

export async function collectAndStoreTrends({ feedUrl = TRENDS_FEED, now = new Date() } = {}) {
  const response = await fetch(feedUrl, {
    headers: { accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      'user-agent': 'ComunicadoresLibres-Trends/1.0 (+https://libres.sbs/)' },
    signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) throw new Error('Google Trends respondió HTTP ' + response.status);
  const xml = await response.text();
  if (xml.length > 2_000_000) throw new Error('El feed de tendencias supera 2 MB');

  const current = parseTrendsFeed(xml);
  if (current.length < 3) throw new Error('Google Trends devolvió menos de tres tendencias; se conserva la medición anterior.');

  const previousRows = await supabaseRequest(
    'trend_snapshots?select=captured_at,trends&order=captured_at.desc&limit=1'
  );
  const previousSnapshot = previousRows?.[0];
  const previous = Object.fromEntries((previousSnapshot?.trends || []).map(item => [
    item.term.toLocaleLowerCase('es-AR'),
    { volume: item.volume, observedAt: previousSnapshot.captured_at }
  ]));

  const trends = rankTrends(current, previous, now);
  const snapshot = {
    captured_at: now.toISOString(),
    source: 'Google Trends Argentina',
    trends
  };
  await supabaseRequest('trend_snapshots', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify(snapshot)
  });
  return snapshot;
}

async function main() {
  const snapshot = await collectAndStoreTrends();
  console.log('Supabase: guardadas ' + snapshot.trends.length + ' tendencias de Argentina a las ' + snapshot.captured_at);
}
const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) main().catch(error => {
  console.error('Actualización del radar de tendencias fallida:', error.message);
  process.exitCode = 1;
});
