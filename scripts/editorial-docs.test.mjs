import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import test from 'node:test';

const readme = await fs.readFile(new URL('../README.md', import.meta.url), 'utf8');

test('documents the Supabase-backed editorial flow instead of the obsolete localStorage CMS', () => {
  assert.match(readme, /ruta `#\/admin` y utiliza Supabase Auth/);
  assert.match(readme, /user\.app_metadata\.role === 'editor'/);
  assert.match(readme, /sesiones públicas consultan únicamente artículos publicados/);
  assert.match(readme, /localStorage.*contenidos locales aún no conciliados/s);
  assert.doesNotMatch(readme, /panel editorial actual guarda contenido en `localStorage`/i);
  assert.doesNotMatch(readme, /no es todavía un CMS multiusuario ni dispone de autenticación segura/i);
});

test('documents the image upload verification and scoped cleanup behavior', () => {
  assert.match(readme, /bucket `cl-article-images`/);
  assert.match(readme, /comprueba la URL pública/);
  assert.match(readme, /únicamente el objeto recién cargado/);
  assert.match(readme, /políticas RLS en Supabase/);
});
