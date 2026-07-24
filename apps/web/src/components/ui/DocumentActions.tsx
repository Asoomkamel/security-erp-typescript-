import { Download, Eye, Printer } from 'lucide-react';
import type { DocumentEntityType } from '../../hooks/useDocumentPdf';
import { ActionButton } from './ActionButton';

export function DocumentActions({
  entityType,
  entityId,
  onPreview,
  onDownload,
  onPrint,
}: {
  entityType: DocumentEntityType;
  entityId: string;
  busy?: boolean;
  onPreview: (entityType: DocumentEntityType, entityId: string) => void | Promise<void>;
  onDownload: (entityType: DocumentEntityType, entityId: string) => void | Promise<void>;
  onPrint: (entityType: DocumentEntityType, entityId: string) => void | Promise<void>;
}) {
  const invalid = !entityId;

  return (
    <div className="action-group" role="group" aria-label="إجراءات المستند">
      <ActionButton
        label="معاينة PDF"
        disabled={invalid}
        onAction={() => onPreview(entityType, entityId)}
      >
        <Eye size={17} />
      </ActionButton>
      <ActionButton
        label="طباعة PDF"
        tone="primary"
        disabled={invalid}
        onAction={() => onPrint(entityType, entityId)}
      >
        <Printer size={17} />
      </ActionButton>
      <ActionButton
        label="تنزيل PDF"
        tone="info"
        disabled={invalid}
        onAction={() => onDownload(entityType, entityId)}
      >
        <Download size={17} />
      </ActionButton>
    </div>
  );
}
