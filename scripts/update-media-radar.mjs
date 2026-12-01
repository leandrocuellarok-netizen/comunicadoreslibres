import { mkdir, writeFile } from 'node:fs/promises';

const feeds = [
  { source: 'La Nación', url: 'https://www.lanacion.com.ar/arc/outboundfeeds/rss/' },
  { source: 'Infobae', url: 'https://www.infobae.com/arc/outboundfeeds/rss/' },
  { source: 'Página/12', url: 'https://www.pagina12.com.ar/arc/outboundfeeds/rss/portada' },
  { source: 'Ámbito', url: 'https://www.ambito.com/rss/pages/home.xml' },
];

const now = new Date();
const maxAgeMs = 36 * 60 * 60 * 1000;
const decode = (value = '') => value
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/gi, ' ')
  .replace(/&amp;/gi, '&')
  .replace(/&quot;/gi, '"')
  .replace(/&#39;|&apos;/gi, "'")
  .replace(/&lt;/gi, '<')
  .replace(/&gt;/gi, '>')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/\s+/g, ' ')
  .trim();

function tag(block, name) {
  const re = new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/' + name + '>', 'i');
  return decode(block.match(re)?.[1] || '');
}
function link(block) {
  const atom = block.match(/<link[^>]+href=["']([^"']+)["']/i)?.[1];
  return atom || tag(block, 'link');
}
function parseFeed(xml, source) {
  const blocks = [...xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)];
  return blocks.map((match) => {
    const block = match[2];
    const title = tag(block, 'title');
    const url = link(block);
    const description = tag(block, 'description') || tag(block, 'summary') || tag(block, 'content');
    const rawDate = tag(block, 'pubDate') || tag(block, 'published') || tag(block, 'updated') || tag(block, 'dc:date');
    const publishedAt = rawDate ? new Date(rawDate) : null;
    return { title, url, description, source, publishedAt };
  }).filter(item => item.title && /^https?:\/\//i.test(item.url) && item.publishedAt && !Number.isNaN(item.publishedAt.valueOf()));
}
const results = await Promise.all(feeds.map(async feed => {
  try {
    const response = await fetch(feed.url, {
      headers: { 'user-agent': 'ComunicadoresLibresRadar/1.0 (+https://libres.sbs/)', accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8' },
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const xml = await response.text();
    return { source: feed.source, ok: true, items: parseFeed(xml, feed.source) };
  } catch (error) {
    console.warn('RSS unavailable:', feed.source, error instanceof Error ? error.message : String(error));
    return { source: feed.source, ok: false, items: [] };
  }
}));

const seen = new Set();
const recent = results.flatMap(feed => feed.items).filter(item => {
  const age = now - item.publishedAt;
  if (age < -2 * 60 * 60 * 1000 || age > maxAgeMs) return false;
  const key = item.url.split('?')[0].replace(/\/$/, '') || item.title.toLowerCase();
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
}).sort((a,b) => b.publishedAt - a.publishedAt);

const politicsPattern = /gobierno|congreso|milei|kirchner|presidente|diputad|senad|eleccion|pol[ií]tic|justicia|tribunal|econom[ií]|inflaci[oó]n|d[oó]lar|mercado|banco|impuesto|presupuesto|empresa|industria|empleo|trabajo|exporta|inversi[oó]n|deuda|salario|sindicato|reforma/i;
const techPattern = /tecnolog[ií]|inteligencia artificial|ciencia|salud|educaci[oó]n|cultura|cine|m[uú]sica|sociedad|ambiente|clima|universidad|investigaci[oó]n|internet|digital|videojuego|deporte|f[uú]tbol/i;
function toItem(item) {
  const date = new Intl.DateTimeFormat('es-AR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit', hour12:false, timeZone:'America/Argentina/Buenos_Aires' }).format(item.publishedAt);
  const summary = item.description ? item.description.slice(0, 230) : 'Abrir la publicación original para consultar el desarrollo y sus fuentes.';
  return {
    term: item.title.toLocaleUpperCase('es-AR').slice(0, 150),
    note: summary + ' · ' + date + ' · ' + item.source,
    url: item.url,
    source: item.source,
  };
}
const politics = recent.filter(item => politicsPattern.test(item.title + ' ' + item.description)).slice(0, 12).map(toItem);
const other = recent.filter(item => techPattern.test(item.title + ' ' + item.description) && !politicsPattern.test(item.title + ' ' + item.description)).slice(0, 12).map(toItem);
const fallback = recent.filter(item => !politicsPattern.test(item.title + ' ' + item.description) && !techPattern.test(item.title + ' ' + item.description)).slice(0, 12).map(toItem);
if (other.length < 4) other.push(...fallback.slice(0, 4 - other.length));

const payload = {
  updatedAt: now.toISOString(),
  windowStart: new Date(now.getTime() - maxAgeMs).toISOString(),
  totalItems: recent.length,
  politics,
  other,
  feeds: results.map(feed => ({ source: feed.source, count: feed.items.length, ok: feed.ok })),
};
await mkdir('public/data', { recursive: true });
await writeFile('public/data/radar-live.json', JSON.stringify(payload, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ updatedAt: payload.updatedAt, totalItems: payload.totalItems, politics: politics.length, other: other.length, feeds: payload.feeds }, null, 2));
