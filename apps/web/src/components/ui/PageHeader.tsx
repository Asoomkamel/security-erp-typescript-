import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useUiStore } from '../../stores/ui-store';

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  const { t } = useTranslation();
  const locale = useUiStore((state) => state.locale);
  const Chevron = locale === 'ar' ? ChevronLeft : ChevronRight;
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <div className="mb-2 flex items-center gap-2 text-[0.76rem] font-semibold muted"><Link className="hover:text-primary-500" to="/">{t('home')}</Link><Chevron size={14} /><span className="truncate">{title}</span></div>
        <h1 className="page-title">{title}</h1>
        {subtitle ? <p className="mt-1.5 max-w-3xl text-sm font-medium muted">{subtitle}</p> : null}
      </div>
      {action ? <div className="page-header-actions">{action}</div> : null}
    </div>
  );
}
