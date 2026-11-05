import { create } from 'zustand';
import type { User } from '@/types/api';

/**
 * Session state. The access token lives only in memory (never localStorage) to keep it out of reach of
 * injected scripts; the long-lived refresh token is an HttpOnly cookie the browser manages.
 */
interface AuthState {
  user: User | null;
  accessToken: string | null;
  /** True until the initial silent refresh has completed. */
  bootstrapping: boolean;
  setSession: (token: string, user: User) => void;
  setUser: (user: User) => void;
  clear: () => void;
  finishBootstrap: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  bootstrapping: true,
  setSession: (accessToken, user) => set({ accessToken, user }),
  setUser: (user) => set({ user }),
  clear: () => set({ user: null, accessToken: null }),
  finishBootstrap: () => set({ bootstrapping: false }),
}));
