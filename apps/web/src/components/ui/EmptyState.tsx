import { Inbox, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export function EmptyState({
  title = 'لا توجد سجلات',
  description = 'ستظهر البيانات هنا عند إضافتها أو استيرادها.',
  icon: Icon = Inbox,
  action,
  hint,
  compact = false,
}: {
  title?: string;
  description?: string;
  icon?: LucideIcon;
  action?: ReactNode;
  hint?: string;
  compact?: boolean;
}) {
  return (
    <div className={`empty-state ${compact ? 'empty-state-compact' : ''}`}>
      <div className="empty-state-icon"><Icon size={compact ? 22 : 28} /></div>
      <div className="min-w-0">
        <h3 className="empty-state-title">{title}</h3>
        <p className="empty-state-description">{description}</p>
        {hint ? <p className="empty-state-hint">{hint}</p> : null}
      </div>
      {action ? <div className="empty-state-action">{action}</div> : null}
    </div>
  );
}
