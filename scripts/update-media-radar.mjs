import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const FEEDS = [
  { name: 'Clarín', site: 'https://www.clarin.com/', url: 'https://www.clarin.com/rss/politica/' },
  { name: 'La Nación', site: 'https://www.lanacion.com.ar/', url: 'https://www.lanacion.com.ar/arc/outboundfeeds/rss/?outputType=xml' },
  { name: 'Página/12', site: 'https://www.pagina12.com.ar/', url: 'https://www.pagina12.com.ar/arc/outboundfeeds/rss/portada' },
  { name: 'Infobae', site: 'https://www.infobae.com/', url: 'https://www.infobae.com/arc/outboundfeeds/rss/category/america/mundo/' },
  { name: 'Ámbito', site: 'https://www.ambito.com/', url: 'https://www.ambito.com/rss/pages/ultimas-noticias.xml' }
];

const STOP_WORDS = new Set(['para','desde','hasta','sobre','entre','tras','ante','bajo','con','sin','por','del','las','los','una','uno','unos','unas','que','como','más','menos','pero','porque','cuando','donde','quien','este','esta','estos','estas','ese','esa','esos','esas','sus','son','ser','fue','han','hay','hoy','ayer','ahora','también','según','cada','todo','toda','todos','todas','contra','argentina','argentino','nacional','nueva','nuevo','primer','primera']);
const POLITICAL_PATTERN = /\b(milei|gobierno|presidente|congreso|senado|diputados|ley|elecciones|pol[ií]tica|justicia|provincia|municipio|gobernador|econom[ií]a|d[oó]lar|presupuesto|estado|sindicato|parlamento|mercosur|brasil|malvinas|reforma)\b/i;

export function decodeXml(value = '') {
  return String(value).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#([0-9]+);/g, (_, code) => String.fromCodePoint(parseInt(code, 10)))
    .replace(/&nbsp;/gi, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/\s+/g, ' ').trim();
}

function extractTag(block, name) {
  const expression = '<(?:(?:[\\w.-]+):)?' + name + '\\b[^>]*>([\\s\\S]*?)<\\/(?:(?:[\\w.-]+):)?' + name + '\\s*>';
  const match = block.match(new RegExp(expression, 'i'));
  return match ? decodeXml(match[1]) : '';
}

function extractLink(block) {
  const expression = /<(?:[\w.-]+:)?link\b([^>]*)>([\s\S]*?)<\/(?:[\w.-]+:)?link\s*>|<(?:[\w.-]+:)?link\b([^>]*)\/>/gi;
  for (const match of block.matchAll(expression)) {
    const attributes = match[1] || match[3] || '';
    const href = attributes.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
    const rel = attributes.match(/\brel\s*=\s*["']([^"']+)["']/i)?.[1];
    const value = href || decodeXml(match[2] || '');
    if (value && (!rel || rel === 'alternate')) {
      try {
        const url = new URL(value);
        if (url.protocol === 'https:') return url.toString();
      } catch { /* Ignore malformed feed links. */ }
    }
  }
  return '';
}

export function parseFeed(xml, source, now = new Date(), windowHours = 24) {
  const current = now instanceof Date ? now.getTime() : new Date(now).getTime();
  const minimum = current - windowHours * 3600000;
  const blocks = [...String(xml).matchAll(/<(?:[\w.-]+:)?item\b[^>]*>[\s\S]*?<\/(?:[\w.-]+:)?item\s*>|<(?:[\w.-]+:)?entry\b[^>]*>[\s\S]*?<\/(?:[\w.-]+:)?entry\s*>/gi)];
  const seen = new Set();
  const items = [];
  for (const match of blocks) {
    const block = match[0];
    const title = extractTag(block, 'title').slice(0, 240);
    const url = extractLink(block);
    const dateText = extractTag(block, 'pubDate') || extractTag(block, 'published') || extractTag(block, 'updated') || extractTag(block, 'date');
    const published = Date.parse(dateText);
    if (!title || !url || !Number.isFinite(published) || published < minimum || published > current + 300000 || seen.has(url)) continue;
    seen.add(url);
    items.push({ title, url, source: source.name, sourceSite: source.site, publishedAt: new Date(published).toISOString() });
  }
  return items.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)).slice(0, 40);
}

function titleTokens(title) {
  return [...new Set(title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .split(/[^a-z0-9]+/).filter(token => token.length > 3 && !STOP_WORDS.has(token)))];
}
function similarity(left, right) {
  const common = left.filter(token => right.includes(token)).length;
  return common >= 2 ? common / Math.min(left.length, right.length) : 0;
}
function groupHeadlines(headlines) {
  const clusters = [];
  for (const headline of [...headlines].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))) {
    const tokens = titleTokens(headline.title);
    const match = clusters.map(cluster => ({ cluster, score: similarity(tokens, cluster.tokens) }))
      .filter(candidate => candidate.score >= 0.5).sort((a, b) => b.score - a.score)[0];
    if (match) {
      match.cluster.items.push(headline);
      match.cluster.tokens = [...new Set([...match.cluster.tokens, ...tokens])];
    } else clusters.push({ tokens, items: [headline] });
  }
  return clusters.sort((a, b) => {
    const sourceDifference = new Set(b.items.map(item => item.source)).size - new Set(a.items.map(item => item.source)).size;
    if (sourceDifference) return sourceDifference;
    if (b.items.length !== a.items.length) return b.items.length - a.items.length;
    return Date.parse(b.items[0].publishedAt) - Date.parse(a.items[0].publishedAt);
  });
}
function toRadarItem(cluster) {
  const representative = cluster.items[0];
  const sources = [...new Set(cluster.items.map(item => item.source))];
  return { title: representative.title, url: representative.url, source: representative.source,
    sourceSite: representative.sourceSite, sources, sourceCount: sources.length, publishedAt: representative.publishedAt };
}

export function buildRadarData(headlines, sourceStatus, now = new Date(), windowHours = 24) {
  const current = now instanceof Date ? now : new Date(now);
  const clusters = groupHeadlines(headlines);
  const political = clusters.filter(cluster => POLITICAL_PATTERN.test(cluster.items[0].title));
  const conversation = [...political, ...clusters.filter(cluster => !political.includes(cluster))].slice(0, 10);
  return {
    schemaVersion: 1, generatedAt: current.toISOString(),
    windowStart: new Date(current.getTime() - windowHours * 3600000).toISOString(),
    windowEnd: current.toISOString(), windowHours, totalHeadlines: headlines.length,
    sources: sourceStatus, mainstream: clusters.slice(0, 10).map(toRadarItem),
    conversation: conversation.map(toRadarItem)
  };
}

async function fetchSource(source, now) {
  const response = await fetch(source.url, {
    headers: { accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      'user-agent': 'ComunicadoresLibres-MediaRadar/1.0 (+https://libres.sbs/)' },
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const xml = await response.text();
  if (xml.length > 2000000) throw new Error('Feed exceeds 2 MB');
  const items = parseFeed(xml, source, now);
  return { items, status: { name: source.name, site: source.site, ok: true, itemCount: items.length } };
}

export async function collectRadar({ feeds = FEEDS, now = new Date() } = {}) {
  const results = await Promise.allSettled(feeds.map(source => fetchSource(source, now)));
  const headlines = [];
  const sourceStatus = results.map((result, index) => {
    if (result.status === 'fulfilled') {
      headlines.push(...result.value.items);
      return result.value.status;
    }
    return { name: feeds[index].name, site: feeds[index].site, ok: false, itemCount: 0 };
  });
  const successfulFeeds = sourceStatus.filter(source => source.ok).length;
  if (successfulFeeds < 2 || headlines.length < 4) {
    throw new Error('Insufficient RSS coverage: ' + successfulFeeds + '/' + feeds.length + ' feeds; ' + headlines.length + ' headlines in the last 24 hours. Previous published radar was not replaced.');
  }
  return buildRadarData(headlines, sourceStatus, now);
}

export async function writeRadarFile(data, outputPath = resolve('public/data/media-radar.json')) {
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

async function main() {
  const now = new Date();
  const data = await collectRadar({ now });
  const output = resolve('public/data/media-radar.json');
  await writeRadarFile(data, output);
  console.log('Media radar refreshed: ' + data.totalHeadlines + ' headlines; ' +
    data.sources.filter(source => source.ok).length + '/' + data.sources.length + ' feeds healthy; ' +
    data.mainstream.length + ' grouped topics.');
  console.log('Window: ' + data.windowStart + ' — ' + data.windowEnd + '; output: ' + output);
}
const isMain = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (isMain) main().catch(error => {
  console.error('Media radar refresh failed:', error.message);
  process.exitCode = 1;
});
