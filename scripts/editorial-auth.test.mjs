import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { requestPasswordSession } from '../src/lib/editorial-auth.js';

const credentials = { email: 'editor@example.test', password: 'test-password' };

test('uses the session returned by password sign-in without a second refresh request', async () => {
  const session = { access_token: 'test-token', user: { id: 'editor-id' } };
  let signInCalls = 0;
  let refreshCalls = 0;
  const auth = {
    async signInWithPassword(receivedCredentials) {
      signInCalls += 1;
      assert.deepEqual(receivedCredentials, credentials);
      return { data: { session }, error: null };
    },
    async refreshSession() {
      refreshCalls += 1;
      throw new Error('A second refresh should not be required');
    }
  };

  const result = await requestPasswordSession(auth, credentials);

  assert.deepEqual(result, { session, error: null });
  assert.equal(signInCalls, 1);
  assert.equal(refreshCalls, 0);
});

test('returns provider authentication errors without inventing a session', async () => {
  const error = new Error('Invalid login credentials');
  const auth = {
    async signInWithPassword() {
      return { data: { session: null }, error };
    }
  };

  assert.deepEqual(await requestPasswordSession(auth, credentials), {
    session: null,
    error
  });
});

test('handles a successful response that contains no session', async () => {
  const auth = {
    async signInWithPassword() {
      return { data: { session: null }, error: null };
    }
  };

  assert.deepEqual(await requestPasswordSession(auth, credentials), {
    session: null,
    error: null
  });
});


test('restores the stored session without forcing an unnecessary token refresh', async () => {
  const session = { access_token: 'stored-token', user: { id: 'editor-id' } };
  let getSessionCalls = 0;
  let refreshCalls = 0;
  const { restoreStoredSession } = await import('../src/lib/editorial-auth.js');
  const auth = {
    async getSession() {
      getSessionCalls += 1;
      return { data: { session }, error: null };
    },
    async refreshSession() {
      refreshCalls += 1;
      throw new Error('The bootstrap must not force a refresh');
    }
  };

  assert.deepEqual(await restoreStoredSession(auth), { session, error: null });
  assert.equal(getSessionCalls, 1);
  assert.equal(refreshCalls, 0);
});

test('keeps a signed-out state when no stored session exists', async () => {
  const { restoreStoredSession } = await import('../src/lib/editorial-auth.js');
  const auth = { async getSession() { return { data: { session: null }, error: null }; } };
  assert.deepEqual(await restoreStoredSession(auth), { session: null, error: null });
});

test('returns stored-session recovery errors to the caller', async () => {
  const { restoreStoredSession } = await import('../src/lib/editorial-auth.js');
  const error = new Error('Session storage unavailable');
  const auth = { async getSession() { return { data: { session: null }, error }; } };
  assert.deepEqual(await restoreStoredSession(auth), { session: null, error });
});


test('editorial login is a native form and submits through the sign-in handler', () => {
  const appSource = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.match(
    appSource,
    /<form className="login" onSubmit=\{e=>\{e\.preventDefault\(\);void signIn\(\)\}\}>/,
    'The login controls must be inside a form so Enter submits the credentials'
  );
  assert.match(
    appSource,
    /<button className="cta" type="submit" disabled=\{busy\}>/,
    'The login action must be the form submit button'
  );
  assert.match(
    appSource,
    /<input type="email" autoComplete="username"[^>]*required/,
    'The email field must use native required validation'
  );
  assert.match(
    appSource,
    /<input type="password" autoComplete="current-password"[^>]*required/,
    'The password field must use native required validation'
  );
});


test('public article requests are restricted to published records while editors can load drafts', () => {
  const appSource = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.ok(
    appSource.includes("resolveCmsQuery(()=>{const articleQuery=supabase.from('articles').select('*').order('date',{ascending:false});") &&
    appSource.includes("return isEditor?articleQuery:articleQuery.eq('published',true)});"),
    'Non-editor sessions must request only published article records'
  );
});


test('editorial login fields have explicit visible labels associated with their inputs', () => {
  const appSource = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.match(appSource, /<label htmlFor="editorial-email">Correo electrónico<\/label><input type="email" autoComplete="username" id="editorial-email"/);
  assert.match(appSource, /<label htmlFor="editorial-password">Contraseña<\/label><input type="password" autoComplete="current-password" id="editorial-password"/);
});
