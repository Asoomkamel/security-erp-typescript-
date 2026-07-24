import { localizedEnumLabel, statusLabels, translateArabicText } from '../../i18n/legacy-translations';
import { useUiStore } from '../../stores/ui-store';

const tones: Record<string, string> = {
  ACTIVE: 'badge-positive',
  ACCEPTED: 'badge-positive',
  APPROVED: 'badge-positive',
  PAID: 'badge-positive',
  RESOLVED: 'badge-positive',
  CLOSED: 'badge-positive',
  COMPLETED: 'badge-positive',
  READY: 'badge-positive',
  CONFIRMED: 'badge-positive',
  RECEIVED: 'badge-positive',

  PENDING: 'badge-warning',
  IN_REVIEW: 'badge-warning',
  PENDING_APPROVAL: 'badge-warning',
  PENDING_REVIEW: 'badge-warning',
  PENDING_CLIENT: 'badge-warning',
  NEEDS_REVISION: 'badge-warning',
  ON_LEAVE: 'badge-warning',
  MEDIUM: 'badge-warning',
  UPLOADED: 'badge-warning',
  VALIDATING: 'badge-warning',
  QUEUED: 'badge-warning',
  PROCESSING: 'badge-warning',
  PARTIALLY_PAID: 'badge-warning',

  OVERDUE: 'badge-danger',
  REJECTED: 'badge-danger',
  CANCELLED: 'badge-danger',
  FAILED: 'badge-danger',
  HAS_ERRORS: 'badge-danger',
  HIGH: 'badge-danger',
  CRITICAL: 'badge-danger',
  SUSPENDED: 'badge-danger',
  TERMINATED: 'badge-danger',

  DRAFT: 'badge-neutral',
  SENT: 'badge-neutral',
  NEW: 'badge-neutral',
  LOW: 'badge-neutral',
  INACTIVE: 'badge-neutral',
};

export function StatusBadge({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const locale = useUiStore((state) => state.locale) as 'ar' | 'en';
  const displayLabel = label
    ? statusLabels[label]?.[locale] ??
      (locale === 'en' ? translateArabicText(label) : label)
    : localizedEnumLabel(status, locale);

  return <span className={`badge ${tones[status] ?? 'badge-neutral'}`}>{displayLabel}</span>;
}
