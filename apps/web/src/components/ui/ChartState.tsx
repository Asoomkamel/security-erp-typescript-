import { BarChart3, CircleHelp } from 'lucide-react';
import type { ReactNode } from 'react';
import { EmptyState } from './EmptyState';

export function ChartState({
  hasData,
  children,
  emptyTitle = 'لا توجد بيانات كافية للرسم',
  emptyDescription = 'أضف أو اعتمد سجلات جديدة ليظهر الاتجاه بصورة دقيقة.',
  note,
}: {
  hasData: boolean;
  children: ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  note?: string;
}) {
  return (
    <div className="chart-state">
      {hasData ? children : <EmptyState compact icon={BarChart3} title={emptyTitle} description={emptyDescription} />}
      {note ? <div className="chart-note"><CircleHelp size={15} />{note}</div> : null}
    </div>
  );
}
