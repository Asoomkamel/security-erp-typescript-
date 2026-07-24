import { useEffect, useState } from 'react';
import { useUiStore } from '../stores/ui-store';

export function useResolvedTheme(): 'light' | 'dark' {
  const theme = useUiStore((state) => state.theme);
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const update = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    mediaQuery.addEventListener('change', update);
    return () => mediaQuery.removeEventListener('change', update);
  }, []);

  if (theme === 'system') return systemDark ? 'dark' : 'light';
  return theme;
}
