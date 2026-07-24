import { Download, ExternalLink, Printer } from 'lucide-react';
import { Modal } from './Modal';

export function PdfModal({
  open,
  onClose,
  url,
  title = 'معاينة PDF',
  fileName = 'document.pdf',
  onPrint,
}: {
  open: boolean;
  onClose: () => void;
  url?: string;
  title?: string;
  fileName?: string;
  onPrint?: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} width="max-w-6xl">
      {url ? (
        <>
          <div className="mb-4 flex flex-wrap justify-end gap-2">
            <a className="btn-secondary" href={url} target="_blank" rel="noreferrer" aria-label="فتح PDF في نافذة جديدة">
              <ExternalLink size={17} /> فتح
            </a>
            <button type="button" className="btn-secondary" onClick={onPrint} aria-label="طباعة PDF">
              <Printer size={17} /> طباعة
            </button>
            <a className="btn-primary" href={url} download={fileName} aria-label="تنزيل PDF">
              <Download size={17} /> تنزيل
            </a>
          </div>
          <iframe className="h-[72vh] w-full rounded-xl border" style={{ borderColor: 'var(--border)' }} src={url} title={title} />
        </>
      ) : (
        <div className="grid h-72 place-items-center muted">
          <div className="text-center">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
            المستند قيد التجهيز...
          </div>
        </div>
      )}
    </Modal>
  );
}
