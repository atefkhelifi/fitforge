import type { Session } from '@supabase/supabase-js';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

import { useLocale } from '@/features/i18n/store';
import { translate } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

type AuthContextValue = {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  /** True after the user opens a "reset password" email link, until the new password is saved. */
  recovering: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<string | null>;
  resendConfirmation: (email: string) => Promise<string | null>;
  updatePassword: (password: string) => Promise<string | null>;
  clearRecovery: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/** Where Supabase sends the user back after an email link (confirmation or password reset). */
function redirectTo(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') return `${window.location.origin}/profile`;
  return 'fitforge://profile';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const locale = useLocale();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(!!supabase);
  // Start in recovery mode when a reset link lands with #type=recovery in the URL.
  const [recovering, setRecovering] = useState(
    () =>
      !!supabase &&
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      /(?:^#|&)type=recovery\b/.test(window.location.hash),
  );

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const clearRecovery = useCallback(() => setRecovering(false), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: !!supabase,
      loading,
      session,
      recovering,
      clearRecovery,
      signIn: async (email, password) => {
        if (!supabase) return translate(locale, 'auth.notConfigured');
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        return error?.message ?? null;
      },
      signUp: async (email, password) => {
        if (!supabase) return translate(locale, 'auth.notConfigured');
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo() } });
        if (error) return error.message;
        return data.session ? null : translate(locale, 'auth.confirmEmail');
      },
      signOut: async () => {
        await supabase?.auth.signOut();
      },
      resetPassword: async (email) => {
        if (!supabase) return translate(locale, 'auth.notConfigured');
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirectTo() });
        return error?.message ?? null;
      },
      resendConfirmation: async (email) => {
        if (!supabase) return translate(locale, 'auth.notConfigured');
        const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: redirectTo() } });
        return error?.message ?? null;
      },
      updatePassword: async (password) => {
        if (!supabase) return translate(locale, 'auth.notConfigured');
        const { error } = await supabase.auth.updateUser({ password });
        if (error) return error.message;
        setRecovering(false);
        return null;
      },
    }),
    [loading, session, locale, recovering, clearRecovery],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
