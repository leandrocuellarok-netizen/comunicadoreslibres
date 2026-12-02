import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
const referralUrl = 'https://www.hostinger.com/ar?REFERRALCODE=VAELEANDRHPT';

test('shows the Hostinger referral only in the Technology and AI section', () => {
  assert.ok(app.includes("section==='Ciencia, tecnología e IA'&&<section className=\"hostinger-referral\""));
  assert.ok(app.includes('SUMATE A HOSTINGER CON NUESTRO PROGRAMA DE REFERIDOS'));
  assert.ok(app.includes('Enlace de referido: Comunicadores Libres podría recibir una comisión'));
  assert.equal(app.split(referralUrl).length - 1, 2);
});

test('keeps the referral links labelled and separate from a sponsorship claim', () => {
  assert.ok(app.includes('HOSTINGER<sup>®</sup>'));
  assert.ok(app.includes('className="hostinger-footer-referral"'));
  assert.equal((app.match(/rel="sponsored noopener noreferrer"/g) || []).length, 2);
  assert.ok(!app.includes('Patrocinado por Hostinger'));
  assert.ok(!app.includes('Hostinger apoya a Comunicadores Libres'));
});

test('styles the technology referral card and discreet footer link responsively', () => {
  assert.ok(css.includes('.hostinger-referral{'));
  assert.ok(css.includes('.hostinger-footer-referral{'));
  assert.ok(css.includes('@media(max-width:650px){.hostinger-referral'));
});
