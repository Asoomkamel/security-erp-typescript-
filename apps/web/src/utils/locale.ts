export function getCurrentIntlLocale(): string {
  if (typeof document === 'undefined') return 'en-US';
  return document.documentElement.lang === 'ar'
    ? 'ar-SA-u-ca-gregory-nu-arab'
    : 'en-US';
}

export function getCurrentCurrencyLabel(): string {
  return typeof document !== 'undefined' && document.documentElement.lang === 'ar'
    ? 'ر.س'
    : 'SAR';
}

export function formatLocalizedDate(value: Date | string | number, options?: Intl.DateTimeFormatOptions): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString(getCurrentIntlLocale(), options);
}

export function formatLocalizedDateTime(value: Date | string | number): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString(getCurrentIntlLocale(), {
    year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}
