import type { AuthError, Session } from '@supabase/supabase-js';

type PasswordCredentials = {
  email: string;
  password: string;
};

type PasswordAuth = {
  signInWithPassword(credentials: PasswordCredentials): Promise<{
    data: { session: Session | null };
    error: AuthError | null;
  }>;
};

export function requestPasswordSession(
  auth: PasswordAuth,
  credentials: PasswordCredentials
): Promise<{ session: Session | null; error: AuthError | null }>;

type StoredSessionAuth = {
  getSession(): Promise<{
    data: { session: Session | null };
    error: AuthError | null;
  }>;
};

export function restoreStoredSession(
  auth: StoredSessionAuth
): Promise<{ session: Session | null; error: AuthError | null }>;
