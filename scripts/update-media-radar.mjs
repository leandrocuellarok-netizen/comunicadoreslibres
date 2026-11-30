import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const TRENDS_FEED = 'https://trends.google.com/trending/rss?geo=AR';

export function decodeXml(value = '') {
  return String(value).replace(/<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>/g, '$1').replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#([0-9]+);/g, (_, code) => String.fromCodePoint(parseInt(code, 10)))
    .replace(/&nbsp;/gi, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/\\s+/g, ' ').trim();
}

function tag(block, name) {
  const expression = '<(?:(?:[\\w.-]+):)?' + name + '\\b[^>]*>([\\s\\S]*?)<\\/(?:(?:[\\w.-]+):)?' + name + '\\s*>';
  return decodeXml(block.match(new RegExp(expression, 'i'))?.[1] || '');
}

export function parseTrendsFeed(xml) {
  const items = [...String(xml).matchAll(/<(?:[\\w.-]+:)?item\\b[^>]*>([\\s\\S]*?)<\\/(?:[\\w.-]+:)?item\\s*>/gi)];
  const unique = new Set();
  return items.map(match => {
    const term = tag(match[1], 'title');
    const traffic = tag(match[1], 'approx_traffic');
    const volume = Number((traffic.match(/[\\d,.]+/) || ['0'])[0].replace(/[,.]/g, ''));
    return { term, volume };
  }).filter(item => item.term && item.volume > 0 && !unique.has(item.term.toLocaleLowerCase('es-AR')) &&
    unique.add(item.term.toLocaleLowerCase('es-AR')));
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

export async function collectTrends({ feedUrl = TRENDS_FEED, now = new Date(), historyPath = '.cache/trends-history.json' } = {}) {
  const response = await fetch(feedUrl, {
    headers: { accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      'user-agent': 'ComunicadoresLibres-Trends/1.0 (+https://libres.sbs/)' },
    signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) throw new Error('Google Trends respondió HTTP ' + response.status);
  const xml = await response.text();
  if (xml.length > 2000000) throw new Error('El feed de tendencias supera 2 MB');
  const current = parseTrendsFeed(xml);
  if (current.length < 3) throw new Error('Google Trends devolvió menos de tres tendencias; se conserva la medición anterior.');
  let previous = {};
  try { previous = JSON.parse(await readFile(historyPath, 'utf8')).terms || {}; }
  catch { /* Primera medición o caché todavía inexistente. */ }
  const trends = rankTrends(current, previous, now);
  const history = { observedAt: now.toISOString(), terms: Object.fromEntries(current.map(item => [
    item.term.toLocaleLowerCase('es-AR'), { volume: item.volume, observedAt: now.toISOString() }
  ])) };
  await mkdir(dirname(resolve(historyPath)), { recursive: true });
  await writeFile(historyPath, JSON.stringify(history, null, 2) + '\\n', 'utf8');
  return { generatedAt: now.toISOString(), source: 'Google Trends Argentina', trends };
}

export async function writeTrendsFile(data, outputPath = 'public/data/media-radar.json') {
  await mkdir(dirname(resolve(outputPath)), { recursive: true });
  await writeFile(outputPath, JSON.stringify(data, null, 2) + '\\n', 'utf8');
}

async function main() {
  const data = await collectTrends();
  await writeTrendsFile(data);
  console.log('Tendencias de Argentina actualizadas: ' + data.trends.length + ' expresiones.');
}
const isMain = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (isMain) main().catch(error => {
  console.error('Actualización del radar de tendencias fallida:', error.message);
  process.exitCode = 1;
});
