import { ref } from 'vue';
import type { User, Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

const user = ref<User | null>(null);
const session = ref<Session | null>(null);
const loading = ref<boolean>(true);
const error = ref<string | null>(null);

let initialized = false;

export function useAuth() {
  async function initAuth() {
    if (initialized) return;
    initialized = true;

    if (!supabase) {
      loading.value = false;
      return;
    }

    try {
      const { data, error: sessionErr } = await supabase.auth.getSession();
      if (sessionErr) {
        error.value = sessionErr.message;
      } else {
        session.value = data.session;
        user.value = data.session?.user ?? null;
      }

      supabase.auth.onAuthStateChange((_event, newSession) => {
        session.value = newSession;
        user.value = newSession?.user ?? null;
        loading.value = false;
      });
    } catch (err: unknown) {
      error.value = err instanceof Error ? err.message : '세션을 불러오는 중 오류가 발생했습니다.';
    } finally {
      loading.value = false;
    }
  }

  async function signInWithGoogle() {
    error.value = null;
    if (!supabase) {
      error.value = 'Supabase 환경 변수가 설정되지 않았습니다. VITE_SUPABASE_URL과 VITE_SUPABASE_ANON_KEY를 확인해주세요.';
      return;
    }

    try {
      const { error: authErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (authErr) {
        error.value = authErr.message;
      }
    } catch (err: unknown) {
      error.value = err instanceof Error ? err.message : 'Google 로그인 중 오류가 발생했습니다.';
    }
  }

  async function signOut() {
    error.value = null;
    if (!supabase) {
      user.value = null;
      session.value = null;
      return;
    }

    try {
      const { error: outErr } = await supabase.auth.signOut();
      if (outErr) {
        error.value = outErr.message;
      } else {
        user.value = null;
        session.value = null;
      }
    } catch (err: unknown) {
      error.value = err instanceof Error ? err.message : '로그아웃 중 오류가 발생했습니다.';
    }
  }

  return {
    user,
    session,
    loading,
    error,
    isConfigured: isSupabaseConfigured(),
    initAuth,
    signInWithGoogle,
    signOut,
  };
}
