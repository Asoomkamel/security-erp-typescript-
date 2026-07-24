import type { LucideIcon } from 'lucide-react';

const toneClass = {
  neutral: 'summary-neutral',
  positive: 'summary-positive',
  warning: 'summary-warning',
  danger: 'summary-danger',
  info: 'summary-info',
};

export function SummaryCard({
  label,
  value,
  caption,
  icon: Icon,
  tone = 'neutral',
}: {
  label: string;
  value: string | number;
  caption?: string;
  icon: LucideIcon;
  tone?: keyof typeof toneClass;
}) {
  return (
    <article className={`summary-card ${toneClass[tone]}`}>
      <div className="summary-icon"><Icon size={21} /></div>
      <div className="min-w-0">
        <p className="summary-label">{label}</p>
        <p className="summary-value">{value}</p>
        {caption ? <p className="summary-caption">{caption}</p> : null}
      </div>
    </article>
  );
}
