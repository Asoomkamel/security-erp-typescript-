import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCheck, FileCheck2, Hourglass, Plus, ReceiptText, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { AppSelect } from '../components/ui/FormControls';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable';
import { ActionButton } from '../components/ui/ActionButton';
import { DocumentActions } from '../components/ui/DocumentActions';
import { LocalizedDateField } from '../components/ui/LocalizedDateField';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { PdfModal } from '../components/ui/PdfModal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SummaryCard } from '../components/ui/SummaryCard';
import { useDocumentPdf } from '../hooks/useDocumentPdf';
import { formatLocalizedDate, getCurrentIntlLocale } from '../utils/locale';

export function ServiceConfirmationsPage() {
  const queryClient = useQueryClient();
  const pdf = useDocumentPdf();
  const [open, setOpen] = useState(false);
  const [contractId, setContractId] = useState('');
  const [form, setForm] = useState({ siteId: '', periodStart: '', periodEnd: '', scheduledGuards: 0, actualGuards: 0, scheduledShifts: 0, actualShifts: 0, overtimeHours: 0, deductions: 0, clientContact: '', clientFeedback: '' });
  const { data: confirmations = [], isLoading } = useQuery({ queryKey: ['service-confirmations'], queryFn: () => api.get('/service-confirmations').then((response) => response.data) });
  const { data: contracts = [] } = useQuery({ queryKey: ['contracts-options'], queryFn: () => api.get('/contracts').then((response) => response.data) });
  const { data: selectedContract } = useQuery({ queryKey: ['contract-detail', contractId], enabled: Boolean(contractId), queryFn: () => api.get(`/contracts/${contractId}`).then((response) => response.data) });

  const create = useMutation({
    mutationFn: () => {
      const contract = contracts.find((item: any) => item.id === contractId);
      return api.post('/service-confirmations', { contractId, clientId: contract.clientId, ...form, siteId: form.siteId || undefined });
    },
    onSuccess: () => { toast.success('تم إنشاء إثبات الخدمة.'); setOpen(false); void queryClient.invalidateQueries({ queryKey: ['service-confirmations'] }); },
    onError: (error: any) => toast.error(error.response?.data?.message ?? 'تعذر إنشاء إثبات الخدمة.'),
  });
  const approve = useMutation({
    mutationFn: (id: string) => api.patch(`/service-confirmations/${id}/status`, { status: 'APPROVED' }),
    onSuccess: () => { toast.success('تم اعتماد إثبات الخدمة.'); void queryClient.invalidateQueries({ queryKey: ['service-confirmations'] }); },
  });
  const invoice = useMutation({
    mutationFn: (id: string) => api.post(`/invoices/from-service-confirmation/${id}`),
    onSuccess: () => toast.success('تم إنشاء فاتورة من إثبات الخدمة.'),
    onError: (error: any) => toast.error(error.response?.data?.message ?? 'تعذر إنشاء الفاتورة.'),
  });

  const summary = useMemo(() => ({
    total: confirmations.length,
    approved: confirmations.filter((item: any) => item.status === 'APPROVED').length,
    pending: confirmations.filter((item: any) => ['DRAFT', 'PENDING_CLIENT', 'IN_REVIEW', 'PENDING'].includes(item.status)).length,
    actualShifts: confirmations.reduce((sum: number, item: any) => sum + Number(item.actualShifts ?? 0), 0),
  }), [confirmations]);

  const columns: DataTableColumn<any>[] = [
    { key: 'contract', header: 'العقد', cell: (item) => <div><div className="font-extrabold text-primary-500">{item.contract.number}</div><div className="text-xs muted">{item.contract.title}</div></div> },
    { key: 'client', header: 'العميل / الموقع', cell: (item) => <div>{item.client.name}<div className="text-xs muted">{item.site?.name ?? 'كل المواقع'}</div></div> },
    { key: 'period', header: 'الفترة', cell: (item) => `${formatLocalizedDate(item.periodStart)} — ${formatLocalizedDate(item.periodEnd)}` },
    { key: 'guards', header: 'الحراس', cell: (item) => <span>{item.actualGuards} / {item.scheduledGuards}</span> },
    { key: 'shifts', header: 'الورديات', cell: (item) => <span>{item.actualShifts} / {item.scheduledShifts}</span> },
    { key: 'overtime', header: 'الإضافي', cell: (item) => `${Number(item.overtimeHours).toLocaleString(getCurrentIntlLocale())} ساعة` },
    { key: 'status', header: 'الحالة', cell: (item) => <StatusBadge status={item.status} /> },
    {
      key: 'actions', header: 'الإجراءات', cell: (item) => (
        <div className="action-group">
          <ActionButton label="اعتماد إثبات الخدمة" tone="success" disabled={item.status === 'APPROVED'} onAction={() => approve.mutateAsync(item.id).then(() => undefined)}><CheckCheck size={18} /></ActionButton>
          <ActionButton label="إنشاء فاتورة من إثبات الخدمة" tone="primary" disabled={item.status !== 'APPROVED'} onAction={() => invoice.mutateAsync(item.id).then(() => undefined)}><ReceiptText size={18} /></ActionButton>
          <DocumentActions entityType="SERVICE_CONFIRMATION" entityId={item.id} onPreview={(type, id) => pdf.preview(type, id, 'معاينة إثبات الخدمة PDF')} onDownload={(type, id) => pdf.download(type, id)} onPrint={(type, id) => pdf.print(type, id)} />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="إثباتات الخدمة" subtitle="الكشوف المعتمدة من العميل كأساس للفوترة وتقييم الحراس" action={<button className="btn-primary" onClick={() => setOpen(true)}><Plus size={18} /> إثبات خدمة جديد</button>} />

      <div className="summary-grid">
        <SummaryCard label="إجمالي الإثباتات" value={summary.total} icon={FileCheck2} tone="neutral" />
        <SummaryCard label="معتمدة" value={summary.approved} icon={ShieldCheck} tone="positive" />
        <SummaryCard label="قيد المتابعة" value={summary.pending} icon={Hourglass} tone={summary.pending ? 'warning' : 'positive'} />
        <SummaryCard label="الورديات المنفذة" value={summary.actualShifts.toLocaleString(getCurrentIntlLocale())} icon={CheckCheck} tone="info" />
      </div>

      <DataTable
        rows={confirmations}
        columns={columns}
        rowKey={(item) => item.id}
        isLoading={isLoading}
        pageSize={7}
        minWidth={1100}
        emptyTitle="لا توجد إثباتات خدمة"
        emptyDescription="أنشئ إثبات خدمة بعد استلام كشف العميل ليصبح أساسًا للاعتماد والفوترة."
        emptyAction={<button type="button" className="btn-primary" onClick={() => setOpen(true)}><Plus size={17} /> إنشاء أول إثبات</button>}
        recordLabel="إثبات"
      />

      <Modal open={open} onClose={() => setOpen(false)} title="إنشاء إثبات خدمة" width="max-w-4xl">
        <form onSubmit={(event) => { event.preventDefault(); create.mutate(); }} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="field-block"><span className="field-label">العقد *</span><AppSelect required className="input" value={contractId} onChange={(event) => { setContractId(event.target.value); setForm({ ...form, siteId: '' }); }}><option value="">اختر العقد</option>{contracts.map((contract: any) => <option key={contract.id} value={contract.id}>{contract.number} - {contract.title}</option>)}</AppSelect></label>
          <label className="field-block"><span className="field-label">الموقع</span><AppSelect className="input" value={form.siteId} onChange={(event) => setForm({ ...form, siteId: event.target.value })}><option value="">كل المواقع</option>{(selectedContract?.sites ?? []).map((entry: any) => <option key={entry.site.id} value={entry.site.id}>{entry.site.name}</option>)}</AppSelect></label>
          <label className="field-block"><span className="field-label">جهة اعتماد العميل</span><input className="input" value={form.clientContact} onChange={(event) => setForm({ ...form, clientContact: event.target.value })} /></label>
          <LocalizedDateField label="بداية الفترة" value={form.periodStart} onChange={(periodStart) => setForm({ ...form, periodStart })} required />
          <LocalizedDateField label="نهاية الفترة" value={form.periodEnd} onChange={(periodEnd) => setForm({ ...form, periodEnd })} required />
          <div className="hidden lg:block" />
          <label className="field-block"><span className="field-label">الحراس المجدولون</span><input type="number" className="input" value={form.scheduledGuards} onChange={(event) => setForm({ ...form, scheduledGuards: Number(event.target.value) })} /></label>
          <label className="field-block"><span className="field-label">الحراس الفعليون</span><input type="number" className="input" value={form.actualGuards} onChange={(event) => setForm({ ...form, actualGuards: Number(event.target.value) })} /></label>
          <label className="field-block"><span className="field-label">الورديات الفعلية</span><input type="number" className="input" value={form.actualShifts} onChange={(event) => setForm({ ...form, actualShifts: Number(event.target.value) })} /></label>
          <label className="field-block"><span className="field-label">الساعات الإضافية</span><input type="number" step="0.25" className="input" value={form.overtimeHours} onChange={(event) => setForm({ ...form, overtimeHours: Number(event.target.value) })} /></label>
          <label className="field-block"><span className="field-label">الخصومات</span><input type="number" step="0.01" className="input" value={form.deductions} onChange={(event) => setForm({ ...form, deductions: Number(event.target.value) })} /></label>
          <label className="field-block sm:col-span-2 lg:col-span-3"><span className="field-label">ملاحظات العميل</span><textarea className="input min-h-24" value={form.clientFeedback} onChange={(event) => setForm({ ...form, clientFeedback: event.target.value })} /></label>
          <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-3"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>إلغاء</button><button className="btn-primary" disabled={create.isPending}><FileCheck2 size={18} /> حفظ الإثبات</button></div>
        </form>
      </Modal>
      <PdfModal open={pdf.open} onClose={pdf.close} url={pdf.url} fileName={pdf.fileName} title={pdf.title} onPrint={() => pdf.printUrl()} />
    </>
  );
}
