export async function requestPasswordSession(auth, credentials) {
  const { data, error } = await auth.signInWithPassword(credentials);
  if (error) return { session: null, error };
  return { session: data.session ?? null, error: null };
}

export async function restoreStoredSession(auth) {
  const { data, error } = await auth.getSession();
  if (error) return { session: null, error };
  return { session: data.session ?? null, error: null };
}
