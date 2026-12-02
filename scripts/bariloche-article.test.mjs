import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const editorial = await readFile(new URL('../src/editorialAdditions.ts', import.meta.url), 'utf8');
const app = await readFile(new URL('../src/App.tsx', import.meta.url), 'utf8');
const id = 'bariloche-vertedero-crisis-ambiental-gwynnie-maiale-lopez-2026-12-02';

test('la investigación de Bariloche se publica con imagen, crédito, fuentes y SEO/GEO', () => {
  const start = editorial.indexOf('"id": "' + id + '"');
  assert.notEqual(start, -1, 'la nota debe existir en el catálogo editorial');
  const end = editorial.indexOf('\n  },\n\n  {', start);
  const article = editorial.slice(start, end > start ? end : undefined);
  for (const value of [
    'Gwynnie Maiale Lopez comparte en Comunicadores Libres',
    'published": true',
    'Cortesía AN Bariloche.',
    'seo_title',
    'seo_description',
    'geo_region',
    'geo_place',
    'https://fopea.org/un-basural-a-cielo-abierto-en-bariloche-una-investigacion-ambiental-sobre-este-destino-turistico-clave/',
    'https://basuralbariloche.fopea.org/',
    'https://www.anbariloche.com.ar/noticias/2026/11/27/124017-una-investigacion-de-fopea-expone-la-alarmante-situacion-del-vertedero-de-bariloche'
  ]) assert.ok(article.includes(value), 'falta el dato editorial: ' + value);
  assert.ok(article.includes('https://anbariloche-s3.cdn.net.ar/s3i233/2026/11/anbariloche/images/02/87/94/2879438_d9a9747fe04fee0d2ec806881f562f1ab848edae25876384476f8970b8491160/'), 'debe usar la imagen acreditada de AN Bariloche');
});

test('la nota ofrece un enlace directo de WhatsApp a la periodista', () => {
  assert.ok(app.includes("selected.id==='" + id + "'"));
  assert.ok(app.includes('https://wa.me/5492664338135'));
  assert.ok(app.includes('Contactar a Gwynnie Maiale Lopez por WhatsApp'));
});


test('la verificación pública incluye la ruta directa de Bariloche en el sitemap', async () => {
  const smoke = await readFile(new URL('./smoke-test-live.mjs', import.meta.url), 'utf8');
  assert.ok(smoke.includes("/agenda/bariloche-vertedero-crisis-ambiental-gwynnie-maiale-lopez/"));
  assert.ok(smoke.includes('Sitemap must include the newly published Bariloche investigation'));
  assert.ok(smoke.includes('Bariloche article direct'));
});
