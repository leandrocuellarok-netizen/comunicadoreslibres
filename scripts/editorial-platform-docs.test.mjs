import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const workflow = readFileSync(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8');

test('documents the actual Supabase editorial login and editor-role gate', () => {
  assert.match(readme, /ruta `#\/admin` y utiliza Supabase Auth/);
  assert.match(readme, /user\.app_metadata\.role === 'editor'/);
  assert.match(app, /session\?\.user\?\.app_metadata\?\.role === 'editor'/);
  assert.match(app, /requestPasswordSession\(supabase\.auth/);
});

test('documents public published-only reads and the editor CMS workflow', () => {
  assert.match(readme, /sesiones públicas consultan únicamente artículos publicados/);
  assert.match(readme, /sesión editorial puede consultar también borradores/);
  assert.match(app, /return isEditor\?articleQuery:articleQuery\.eq\('published',true\)/);
  assert.match(readme, /localStorage.*contenidos locales todavía no conciliados/s);
  assert.doesNotMatch(readme, /panel editorial actual guarda contenido en `localStorage`/i);
  assert.doesNotMatch(readme, /no dispone de autenticación segura/i);
});

test('documents the real public image bucket and bounded upload verification', () => {
  assert.match(readme, /bucket público `cl-article-images`/);
  assert.match(readme, /JPG, PNG, WebP y AVIF de hasta 8 MiB/);
  assert.match(readme, /Range: bytes=0-0/);
  assert.match(readme, /eliminar exclusivamente el objeto recién cargado/);
  assert.match(app, /verifyUploadedPublicImage\(data\.publicUrl,file\.type,path,storage\)/);
});

test('documents the existing main-only production deployment guard', () => {
  assert.match(readme, /despliegue de producción está restringido a la rama `main`/);
  assert.match(workflow, /if: github\.event_name != 'pull_request' && github\.ref == 'refs\/heads\/main'/);
});
