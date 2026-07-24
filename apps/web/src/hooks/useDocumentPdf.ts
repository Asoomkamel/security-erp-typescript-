import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { api } from '../api/client';

export type DocumentEntityType =
  | 'QUOTATION'
  | 'CONTRACT'
  | 'CONTRACT_AMENDMENT'
  | 'SALES_INVOICE'
  | 'PURCHASE_INVOICE'
  | 'SERVICE_CONFIRMATION'
  | 'SETTLEMENT'
  | 'RECEIPT'
  | 'PAYMENT';

type PreparedPdf = { url: string; fileName: string };

type DocumentRecord = {
  id: string;
  status: 'QUEUED' | 'PROCESSING' | 'READY' | 'FAILED';
  fileName?: string;
  errorMessage?: string | null;
};

function apiErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'response' in error) {
    const response = (error as { response?: { status?: number; data?: { message?: string | string[] } } }).response;
    const message = response?.data?.message;
    if (Array.isArray(message)) return message.join(', ');
    if (typeof message === 'string') return message;
    if (response?.status === 401) return 'انتهت جلسة الدخول. سجّل الدخول مرة أخرى.';
    if (response?.status === 403) return 'لا تملك صلاحية تنفيذ هذا الإجراء.';
    if (response?.status === 404) return 'تعذر العثور على السجل أو المستند المطلوب.';
  }
  return error instanceof Error && error.message ? error.message : fallback;
}

async function waitForReady(documentId: string): Promise<DocumentRecord> {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const response = await api.get<DocumentRecord>(`/documents/${documentId}`);
    if (response.data.status === 'READY') return response.data;
    if (response.data.status === 'FAILED') {
      throw new Error(response.data.errorMessage ?? 'فشل توليد ملف PDF.');
    }
    await new Promise((resolve) => window.setTimeout(resolve, 750));
  }
  throw new Error('استغرق توليد PDF وقتًا أطول من المتوقع.');
}

export function useDocumentPdf() {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string>();
  const [title, setTitle] = useState('معاينة PDF');
  const [fileName, setFileName] = useState('document.pdf');
  const [busy, setBusy] = useState(false);
  const objectUrls = useRef(new Set<string>());
  const previewUrl = useRef<string>();

  const rememberUrl = useCallback((blob: Blob) => {
    const blobUrl = URL.createObjectURL(blob);
    objectUrls.current.add(blobUrl);
    return blobUrl;
  }, []);

  const revokeUrl = useCallback((value?: string) => {
    if (!value || !objectUrls.current.has(value)) return;
    URL.revokeObjectURL(value);
    objectUrls.current.delete(value);
  }, []);

  useEffect(() => () => {
    objectUrls.current.forEach((item) => URL.revokeObjectURL(item));
    objectUrls.current.clear();
  }, []);

  const queuePdf = useCallback(async (entityType: DocumentEntityType, entityId: string): Promise<PreparedPdf> => {
    const request = await api.post<DocumentRecord>('/documents/pdf', { entityType, entityId });
    const documentRecord = await waitForReady(request.data.id);
    const response = await api.get(`/documents/${documentRecord.id}/file`, { responseType: 'blob' });
    return {
      url: rememberUrl(response.data),
      fileName: documentRecord.fileName ?? `${entityType.toLowerCase()}.pdf`,
    };
  }, [rememberUrl]);

  const directPdf = useCallback(async (entityType: DocumentEntityType, entityId: string): Promise<PreparedPdf> => {
    const response = await api.post('/documents/pdf/direct', { entityType, entityId }, { responseType: 'blob' });
    const disposition = String(response.headers['content-disposition'] ?? '');
    const match = disposition.match(/filename="?([^";]+)"?/i);
    return {
      url: rememberUrl(response.data),
      fileName: match?.[1] ?? `${entityType.toLowerCase()}-${entityId}.pdf`,
    };
  }, [rememberUrl]);

  const prepare = useCallback(async (entityType: DocumentEntityType, entityId: string): Promise<PreparedPdf> => {
    if (!entityId) throw new Error('معرّف السجل غير صالح.');
    try {
      return await queuePdf(entityType, entityId);
    } catch (queueError) {
      try {
        return await directPdf(entityType, entityId);
      } catch (directError) {
        throw new Error(apiErrorMessage(directError, apiErrorMessage(queueError, 'تعذر إنشاء ملف PDF.')));
      }
    }
  }, [directPdf, queuePdf]);

  const preview = useCallback(async (entityType: DocumentEntityType, entityId: string, documentTitle: string) => {
    setBusy(true);
    setOpen(true);
    setUrl(undefined);
    setTitle(documentTitle);
    const toastId = toast.loading('جارٍ تجهيز معاينة PDF...');
    try {
      const prepared = await prepare(entityType, entityId);
      revokeUrl(previewUrl.current);
      previewUrl.current = prepared.url;
      setFileName(prepared.fileName);
      setUrl(prepared.url);
      toast.success('أصبحت المعاينة جاهزة.', { id: toastId });
    } catch (error) {
      setOpen(false);
      toast.error(apiErrorMessage(error, 'تعذر إنشاء ملف PDF.'), { id: toastId });
    } finally {
      setBusy(false);
    }
  }, [prepare, revokeUrl]);

  const download = useCallback(async (entityType: DocumentEntityType, entityId: string) => {
    setBusy(true);
    const toastId = toast.loading('جارٍ تجهيز ملف التنزيل...');
    try {
      const prepared = await prepare(entityType, entityId);
      const anchor = document.createElement('a');
      anchor.href = prepared.url;
      anchor.download = prepared.fileName;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => revokeUrl(prepared.url), 30_000);
      toast.success('بدأ تنزيل المستند.', { id: toastId });
    } catch (error) {
      toast.error(apiErrorMessage(error, 'تعذر تنزيل ملف PDF.'), { id: toastId });
    } finally {
      setBusy(false);
    }
  }, [prepare, revokeUrl]);

  const showPrintFallback = useCallback((prepared: PreparedPdf) => {
    revokeUrl(previewUrl.current);
    previewUrl.current = prepared.url;
    setFileName(prepared.fileName);
    setTitle('معاينة المستند قبل الطباعة');
    setUrl(prepared.url);
    setOpen(true);
    toast.info('استخدم زر «طباعة» داخل نافذة المعاينة.');
  }, [revokeUrl]);

  const print = useCallback(async (entityType: DocumentEntityType, entityId: string) => {
    // Open synchronously so browsers do not treat the print window as a blocked popup.
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      const isArabic = document.documentElement.dir === 'rtl';
      const loadingText = isArabic ? 'جارٍ تجهيز المستند للطباعة...' : 'Preparing the document for printing...';
      const loadingTitle = isArabic ? 'تجهيز الطباعة' : 'Preparing print';
      printWindow.document.write(`<!doctype html><html lang="${isArabic ? 'ar' : 'en'}" dir="${isArabic ? 'rtl' : 'ltr'}"><meta charset="utf-8"><title>${loadingTitle}</title><body style="font-family:Segoe UI,Tahoma,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0"><div>${loadingText}</div></body></html>`);
      printWindow.document.close();
    }

    setBusy(true);
    const toastId = toast.loading('جارٍ تجهيز المستند للطباعة...');
    try {
      const prepared = await prepare(entityType, entityId);
      if (!printWindow || printWindow.closed) {
        showPrintFallback(prepared);
        toast.success('المستند جاهز للمعاينة والطباعة.', { id: toastId });
        return;
      }

      printWindow.location.replace(prepared.url);
      printWindow.focus();
      window.setTimeout(() => {
        try {
          printWindow.focus();
          printWindow.print();
        } catch {
          showPrintFallback(prepared);
        }
      }, 1400);
      window.setTimeout(() => revokeUrl(prepared.url), 120_000);
      toast.success('تم فتح نافذة الطباعة.', { id: toastId });
    } catch (error) {
      if (printWindow && !printWindow.closed) printWindow.close();
      toast.error(apiErrorMessage(error, 'تعذر تجهيز المستند للطباعة.'), { id: toastId });
    } finally {
      setBusy(false);
    }
  }, [prepare, revokeUrl, showPrintFallback]);

  const printUrl = useCallback((pdfUrl?: string) => {
    const target = pdfUrl ?? url;
    if (!target) {
      toast.error('لا يوجد مستند جاهز للطباعة.');
      return;
    }

    const printWindow = window.open(target, '_blank');
    if (!printWindow) {
      toast.error('منع المتصفح نافذة الطباعة. اسمح بالنوافذ المنبثقة لهذا الموقع.');
      return;
    }
    window.setTimeout(() => {
      try {
        printWindow.focus();
        printWindow.print();
      } catch {
        toast.info('استخدم أمر الطباعة من نافذة PDF الجديدة.');
      }
    }, 1200);
  }, [url]);

  const close = useCallback(() => {
    setOpen(false);
    setUrl(undefined);
    const previous = previewUrl.current;
    previewUrl.current = undefined;
    window.setTimeout(() => revokeUrl(previous), 300);
  }, [revokeUrl]);

  return { open, url, title, fileName, busy, preview, download, print, printUrl, close };
}
