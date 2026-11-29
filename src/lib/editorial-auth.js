export async function requestPasswordSession(auth, credentials) {
  const { data, error } = await auth.signInWithPassword(credentials);
  if (error) return { session: null, error };
  return { session: data.session ?? null, error: null };
}
