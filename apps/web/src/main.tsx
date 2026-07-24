import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import './index.css';
import './i18n/config';
import { App } from './app/App';
import { LegacyTranslationBridge } from './i18n/LegacyTranslationBridge';
import { useUiStore } from './stores/ui-store';
import { GlobalButtonTooltips } from './components/ui/GlobalButtonTooltips';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
    mutations: { retry: 0 },
  },
});

useUiStore.getState().apply();

function AppToaster() {
  const locale = useUiStore((state) => state.locale);
  return (
    <Toaster
      key={locale}
      richColors
      position="top-center"
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
    />
  );
}

const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
const applySystemTheme = () => {
  if (useUiStore.getState().theme === 'system') {
    useUiStore.getState().apply();
  }
};
mediaQuery.addEventListener?.('change', applySystemTheme);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
        <LegacyTranslationBridge />
        <GlobalButtonTooltips />
        <AppToaster />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);
