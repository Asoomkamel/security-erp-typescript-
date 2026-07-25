import { create } from 'zustand';

export type AuthUser = {
  id: string;
  email: string;
  fullName?: string;
  role: string;
  branchId: string | null;
};

const csrfStorageKey = 'security-erp-csrf-token';

const readStoredCsrfToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage.getItem(csrfStorageKey);
};

type AuthState = {
  user: AuthUser | null;
  csrfToken: string | null;
  initialized: boolean;
  setUser: (user: AuthUser | null) => void;
  setCsrfToken: (token: string | null) => void;
  setInitialized: (value: boolean) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  csrfToken: readStoredCsrfToken(),
  initialized: false,
  setUser: (user) => set({ user }),
  setCsrfToken: (csrfToken) => {
    if (typeof window !== 'undefined') {
      if (csrfToken) {
        window.sessionStorage.setItem(csrfStorageKey, csrfToken);
      } else {
        window.sessionStorage.removeItem(csrfStorageKey);
      }
    }
    set({ csrfToken });
  },
  setInitialized: (initialized) => set({ initialized }),
}));
