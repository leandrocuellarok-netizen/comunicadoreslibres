import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRadarData, collectRadar, parseFeed } from './update-media-radar.mjs';

const now = new Date('2026-11-30T19:00:00.000Z');
const source = { name: 'Medio Uno', site: 'https://medio.example/', url: 'https://medio.example/rss.xml' };

function makeFeedXml(prefix, titles) {
  const items = titles.map((title, index) =>
    '<item><title>' + title + '</title><link>https://' + prefix + '.example/' + index +
    '</link><pubDate>Mon, 30 Nov 2026 18:' + String(50 - index).padStart(2, '0') +
    ':00 GMT</pubDate></item>'
  ).join('');
  return '<rss><channel>' + items + '</channel></rss>';
}

async function withMockFetch(responses, callback) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    const response = responses.get(String(url));
    if (response instanceof Error) throw response;
    return {
      ok: Boolean(response?.ok),
      status: response?.status ?? 503,
      text: async () => response?.xml ?? ''
    };
  };
  try {
    return await callback();
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test('parseFeed reads RSS headlines, decodes entities and rejects stale or insecure links', () => {
  const xml = '<?xml version="1.0"?><rss><channel>' +
    '<item><title><![CDATA[El Congreso debate una nueva ley &amp; reforma]]></title><link>https://medio.example/politica/congreso-ley</link><pubDate>Mon, 30 Nov 2026 18:30:00 GMT</pubDate></item>' +
    '<item><title>Nota vieja</title><link>https://medio.example/vieja</link><pubDate>Sun, 29 Nov 2026 10:00:00 GMT</pubDate></item>' +
    '<item><title>Enlace inseguro</title><link>http://medio.example/inseguro</link><pubDate>Mon, 30 Nov 2026 18:40:00 GMT</pubDate></item>' +
    '</channel></rss>';
  const items = parseFeed(xml, source, now);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'El Congreso debate una nueva ley & reforma');
  assert.equal(items[0].source, 'Medio Uno');
  assert.equal(items[0].url, 'https://medio.example/politica/congreso-ley');
});

test('parseFeed supports Atom entries and link href attributes', () => {
  const xml = '<feed xmlns="http://www.w3.org/2005/Atom"><entry>' +
    '<title>El Gobierno presenta el presupuesto</title>' +
    '<link rel="alternate" href="https://medio.example/presupuesto"/>' +
    '<updated>2026-11-30T18:20:00Z</updated></entry></feed>';
  const items = parseFeed(xml, source, now);
  assert.equal(items.length, 1);
  assert.equal(items[0].url, 'https://medio.example/presupuesto');
});

test('buildRadarData groups related headlines across publishers and keeps original links', () => {
  const headlines = [
    { title: 'El Congreso debate la reforma laboral', url: 'https://a.example/1', source: 'Medio A', sourceSite: 'https://a.example/', publishedAt: '2026-11-30T18:50:00.000Z' },
    { title: 'Congreso: debate por la reforma laboral', url: 'https://b.example/2', source: 'Medio B', sourceSite: 'https://b.example/', publishedAt: '2026-11-30T18:40:00.000Z' },
    { title: 'La agenda cultural del fin de semana', url: 'https://c.example/3', source: 'Medio C', sourceSite: 'https://c.example/', publishedAt: '2026-11-30T18:30:00.000Z' }
  ];
  const data = buildRadarData(headlines, [{ name: 'Medio A', ok: true, itemCount: 1 }], now);
  assert.equal(data.schemaVersion, 1);
  assert.equal(data.totalHeadlines, 3);
  assert.equal(data.mainstream.length, 2);
  assert.equal(data.mainstream[0].sourceCount, 2);
  assert.deepEqual(data.mainstream[0].sources, ['Medio A', 'Medio B']);
  assert.equal(data.mainstream[0].url, 'https://a.example/1');
  assert.ok(data.conversation.some(item => /Congreso/i.test(item.title)));
  assert.equal(data.windowHours, 24);
});

test('collectRadar combines successful feeds and reports a failed source without losing coverage', async () => {
  const feeds = [
    { name: 'Medio A', site: 'https://a.example/', url: 'https://a.example/rss.xml' },
    { name: 'Medio B', site: 'https://b.example/', url: 'https://b.example/rss.xml' },
    { name: 'Medio C', site: 'https://c.example/', url: 'https://c.example/rss.xml' }
  ];
  const responses = new Map([
    [feeds[0].url, { ok: true, status: 200, xml: makeFeedXml('a', ['El Congreso debate la ley de transparencia', 'La industria anuncia inversiones regionales']) }],
    [feeds[1].url, { ok: true, status: 200, xml: makeFeedXml('b', ['El Gobierno presenta el presupuesto nacional', 'Una nueva investigación científica llega al país']) }],
    [feeds[2].url, { ok: false, status: 503 }]
  ]);

  const data = await withMockFetch(responses, () => collectRadar({ feeds, now }));

  assert.equal(data.totalHeadlines, 4);
  assert.equal(data.sources.filter(item => item.ok).length, 2);
  assert.deepEqual(data.sources.map(item => item.ok), [true, true, false]);
  assert.equal(data.mainstream.length, 4);
});

test('collectRadar rejects insufficient feed health or headline volume before data can be written', async () => {
  const feeds = [
    { name: 'Medio A', site: 'https://a.example/', url: 'https://a.example/rss.xml' },
    { name: 'Medio B', site: 'https://b.example/', url: 'https://b.example/rss.xml' }
  ];

  await withMockFetch(new Map([
    [feeds[0].url, { ok: true, status: 200, xml: makeFeedXml('a', ['El Congreso debate la ley', 'La industria anuncia inversiones', 'La economía regional mejora', 'Una investigación científica avanza']) }],
    [feeds[1].url, { ok: false, status: 503 }]
  ]), async () => {
    await assert.rejects(
      collectRadar({ feeds, now }),
      /Insufficient RSS coverage: 1\/2 feeds; 4 headlines/
    );
  });

  await withMockFetch(new Map([
    [feeds[0].url, { ok: true, status: 200, xml: makeFeedXml('a', ['El Congreso debate la ley']) }],
    [feeds[1].url, { ok: true, status: 200, xml: makeFeedXml('b', ['La industria anuncia inversiones', 'La economía regional mejora']) }]
  ]), async () => {
    await assert.rejects(
      collectRadar({ feeds, now }),
      /Insufficient RSS coverage: 2\/2 feeds; 3 headlines/
    );
  });
});
