import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserPreferences } from '@security-erp/shared';
import i18n from '../i18n/config';

const defaults: UserPreferences = {
  locale: 'ar',
  theme: 'light',
  sidebarTheme: 'semi-dark',
  sidebarCollapsed: false,
  sidebarWidth: 300,
  uiScale: 1.05,
  density: 'comfortable',
  paperSize: 'A4',
  printOrientation: 'portrait',
};

type UiState = UserPreferences & {
  setPreference: <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K],
  ) => void;
  hydrate: (preferences: Partial<UserPreferences>) => void;
  apply: () => void;
};

function normalizedPreferences(
  preferences: Partial<UserPreferences>,
): Partial<UserPreferences> {
  const normalized: Partial<UserPreferences> = {};

  if (preferences.locale === 'ar' || preferences.locale === 'en') {
    normalized.locale = preferences.locale;
  }
  if (
    preferences.theme === 'light' ||
    preferences.theme === 'dark' ||
    preferences.theme === 'system'
  ) {
    normalized.theme = preferences.theme;
  }
  if (
    preferences.sidebarTheme === 'light' ||
    preferences.sidebarTheme === 'dark' ||
    preferences.sidebarTheme === 'semi-dark'
  ) {
    normalized.sidebarTheme = preferences.sidebarTheme;
  }
  if (typeof preferences.sidebarCollapsed === 'boolean') {
    normalized.sidebarCollapsed = preferences.sidebarCollapsed;
  }
  if (typeof preferences.sidebarWidth === 'number') {
    normalized.sidebarWidth = Math.min(
      380,
      Math.max(240, preferences.sidebarWidth),
    );
  }
  if (typeof preferences.uiScale === 'number') {
    normalized.uiScale = Math.min(1.3, Math.max(0.95, preferences.uiScale));
  }
  if (
    preferences.density === 'comfortable' ||
    preferences.density === 'compact'
  ) {
    normalized.density = preferences.density;
  }
  if (preferences.paperSize === 'A4' || preferences.paperSize === 'Letter') {
    normalized.paperSize = preferences.paperSize;
  }
  if (
    preferences.printOrientation === 'portrait' ||
    preferences.printOrientation === 'landscape'
  ) {
    normalized.printOrientation = preferences.printOrientation;
  }

  return normalized;
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      ...defaults,
      setPreference: (key, value) => {
        set(normalizedPreferences({ [key]: value }) as Partial<UiState>);
        queueMicrotask(() => get().apply());
      },
      hydrate: (preferences) => {
        set(normalizedPreferences(preferences));
        queueMicrotask(() => get().apply());
      },
      apply: () => {
        if (typeof document === 'undefined') return;

        const state = get();
        const root = document.documentElement;
        const prefersDark =
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-color-scheme: dark)').matches;
        const resolvedTheme =
          state.theme === 'system'
            ? prefersDark
              ? 'dark'
              : 'light'
            : state.theme;

        root.classList.toggle('dark', resolvedTheme === 'dark');
        root.dataset.theme = resolvedTheme;
        root.dataset.sidebarTheme = state.sidebarTheme;
        root.dir = state.locale === 'ar' ? 'rtl' : 'ltr';
        root.lang = state.locale;
        root.style.setProperty('--ui-scale', String(state.uiScale));
        root.style.setProperty(
          '--sidebar-width',
          `${state.sidebarCollapsed ? 80 : state.sidebarWidth}px`,
        );

        document.body.classList.toggle(
          'sidebar-collapsed',
          state.sidebarCollapsed,
        );
        document.body.classList.toggle(
          'density-compact',
          state.density === 'compact',
        );

        void i18n.changeLanguage(state.locale);
      },
    }),
    {
      name: 'security-erp-ui',
      version: 3,
      migrate: (persistedState, version) => {
        const persisted = persistedState as Partial<UserPreferences>;
        const upgraded =
          version < 3
            ? {
                ...persisted,
                uiScale: Math.max(1.05, persisted.uiScale ?? 1.05),
                sidebarWidth: Math.min(380, Math.max(240, persisted.sidebarWidth ?? 300)),
              }
            : persisted;

        return {
          ...defaults,
          ...normalizedPreferences(upgraded),
        } as UiState;
      },
      merge: (persisted, current) => ({
        ...current,
        ...normalizedPreferences((persisted as Partial<UiState>) ?? {}),
      }),
    },
  ),
);
