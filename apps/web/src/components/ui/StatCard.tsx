import type { LucideIcon } from 'lucide-react';

const toneClasses = {
  primary: 'stat-primary bg-primary-500/10 text-primary-500',
  success: 'stat-success bg-success/10 text-success',
  warning: 'stat-warning bg-warning/10 text-warning',
  danger: 'stat-danger bg-danger/10 text-danger',
  info: 'stat-info bg-info/10 text-info',
};

const trendClasses = {
  positive: 'trend-positive',
  warning: 'trend-warning',
  danger: 'trend-danger',
  neutral: 'trend-neutral',
};

export function StatCard({
  title,
  value,
  trend,
  trendTone = 'neutral',
  description,
  icon: Icon,
  tone = 'primary',
  empty = false,
}: {
  title: string;
  value: string | number;
  trend?: string;
  trendTone?: keyof typeof trendClasses;
  description?: string;
  icon: LucideIcon;
  tone?: keyof typeof toneClasses;
  empty?: boolean;
}) {
  return (
    <div className={`card stat-card stat-${tone} flex items-start justify-between gap-4 ${empty ? 'stat-empty' : ''}`}>
      <div className="relative z-[1] min-w-0">
        <p className="stat-title">{title}</p>
        <p className="stat-value">{value}</p>
        {trend ? <p className={`stat-trend ${trendClasses[trendTone]}`}>{trend}</p> : null}
        {description ? <p className="stat-description">{description}</p> : null}
      </div>
      <div className={`stat-icon ${toneClasses[tone]}`}><Icon size={24} /></div>
    </div>
  );
}
