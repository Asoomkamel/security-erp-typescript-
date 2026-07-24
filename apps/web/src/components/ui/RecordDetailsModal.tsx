import type { ReactNode } from 'react';
import { Modal } from './Modal';

export type DetailField = {
  label: string;
  value: ReactNode;
  wide?: boolean;
};

export function RecordDetailsModal({
  open,
  onClose,
  title,
  fields,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  fields: DetailField[];
  children?: ReactNode;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} width="max-w-3xl">
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map((field) => (
          <div key={field.label} className={`detail-field ${field.wide ? 'sm:col-span-2' : ''}`}>
            <div className="detail-label">{field.label}</div>
            <div className="detail-value">{field.value ?? '-'}</div>
          </div>
        ))}
      </div>
      {children}
    </Modal>
  );
}
