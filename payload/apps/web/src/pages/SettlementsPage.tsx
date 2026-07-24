import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { HandCoins, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { AppSelect } from '../components/ui/FormControls';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable';
import { DocumentActions } from '../components/ui/DocumentActions';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { LocalizedDateField } from '../components/ui/LocalizedDateField';
import { PdfModal } from '../components/ui/PdfModal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useDocumentPdf } from '../hooks/useDocumentPdf';
import { getCurrentIntlLocale } from '../utils/locale';

export function SettlementsPage() {
  const queryClient = useQueryClient();
  const pdf = useDocumentPdf();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ providerId: '', workerId: '', periodStart: '', periodEnd: '', description: '', quantity: 1, rate: 0, deductions: 0 });
  const { data: settlements = [], isLoading } = useQuery({ queryKey: ['settlements'], queryFn: () => api.get('/settlements').then((response) => response.data) });
  const { data: providers = [] } = useQuery({ queryKey: ['providers-options'], queryFn: () => api.get('/providers').then((response) => response.data) });
  const { data: workers = [] } = useQuery({ queryKey: ['workers-external'], queryFn: () => api.get('/workers').then((response) => response.data.filter((worker: any) => ['EXTERNAL_GUARD', 'SUPPLIER_GUARD'].includes(worker.workerType))) });
  const create = useMutation({
    mutationFn: () => api.post('/settlements', {
      providerId: form.providerId || undefined,
      periodStart: form.periodStart,
      periodEnd: form.periodEnd,
      deductions: Number(form.deductions),
      lines: [{ workerId: form.workerId || undefined, description: form.description, quantity: Number(form.quantity), rate: Number(form.rate) }],
    }),
    onSuccess: () => { toast.success('تم إنشاء التسوية.'); setOpen(false); void queryClient.invalidateQueries({ queryKey: ['settlements'] }); },
    onError: (error: any) => toast.error(error.response?.data?.message ?? 'تعذر إنشاء التسوية.'),
  });
  const approve = useMutation({
    mutationFn: (id: string) => api.patch(`/settlements/${id}/status`, { status: 'APPROVED' }),
    onSuccess: () => { toast.success('تم اعتماد التسوية.'); void queryClient.invalidateQueries({ queryKey: ['settlements'] }); },
  });

  const columns: DataTableColumn<any>[] = [
    { key: 'number', header: 'رقم التسوية', cell: (item) => <div className="flex items-center gap-2"><div className="summary-icon summary-warning"><HandCoins size={17} /></div><div><div className="font-extrabold text-primary-500">{item.number}</div><div className="text-xs muted">{new Date(item.createdAt).toLocaleDateString(getCurrentIntlLocale())}</div></div></div> },
    { key: 'provider', header: 'المورد', cell: (item) => item.provider?.name ?? 'حارس خارجي مباشر' },
    { key: 'period', header: 'الفترة', cell: (item) => `${new Date(item.periodStart).toLocaleDateString(getCurrentIntlLocale())} — ${new Date(item.periodEnd).toLocaleDateString(getCurrentIntlLocale())}` },
    { key: 'lines', header: 'البنود', cell: (item) => item._count.lines },
    { key: 'total', header: 'الإجمالي', cell: (item) => `${Number(item.subtotal).toLocaleString(getCurrentIntlLocale(), { minimumFractionDigits: 2 })} ر.س` },
    { key: 'deductions', header: 'الخصومات', cell: (item) => `${Number(item.deductions).toLocaleString(getCurrentIntlLocale(), { minimumFractionDigits: 2 })} ر.س` },
    { key: 'net', header: 'الصافي', cell: (item) => <strong>{Number(item.netAmount).toLocaleString(getCurrentIntlLocale(), { minimumFractionDigits: 2 })} ر.س</strong> },
    { key: 'paid', header: 'المدفوع', cell: (item) => `${Number(item.paidAmount).toLocaleString(getCurrentIntlLocale(), { minimumFractionDigits: 2 })} ر.س` },
    { key: 'status', header: 'الحالة', cell: (item) => <StatusBadge status={item.status} /> },
    { key: 'actions', header: 'الإجراءات', cell: (item) => <div className="action-group"><button type="button" className="btn-secondary px-3 py-2 text-xs" disabled={item.status !== 'DRAFT'} onClick={() => approve.mutate(item.id)} aria-label="اعتماد التسوية">اعتماد</button><DocumentActions entityType="SETTLEMENT" entityId={item.id} onPreview={(type, id) => pdf.preview(type, id, 'معاينة التسوية PDF')} onDownload={(type, id) => pdf.download(type, id)} onPrint={(type, id) => pdf.print(type, id)} /></div> },
  ];

  return (
    <>
      <PageHeader title="التسويات" subtitle="مستحقات الحراس الخارجيين وشركات التوريد وفق طرق دفع مرنة" action={<button className="btn-primary" onClick={() => setOpen(true)}><Plus size={18} /> تسوية جديدة</button>} />
      <DataTable
        rows={settlements}
        columns={columns}
        rowKey={(item) => item.id}
        isLoading={isLoading}
        pageSize={8}
        minWidth={1260}
        emptyTitle="لا توجد تسويات"
        emptyDescription="أنشئ تسوية لمستحقات حارس خارجي أو شركة توريد."
        emptyAction={<button type="button" className="btn-primary" onClick={() => setOpen(true)}><Plus size={17} /> إنشاء تسوية</button>}
        recordLabel="تسوية"
      />
      <Modal open={open} onClose={() => setOpen(false)} title="إنشاء تسوية" width="max-w-4xl">
        <form onSubmit={(event) => { event.preventDefault(); create.mutate(); }} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label><span className="mb-2 block text-sm font-medium">شركة التوريد</span><AppSelect className="input" value={form.providerId} onChange={(event) => setForm({ ...form, providerId: event.target.value })}><option value="">دفع مباشر لحارس</option>{providers.map((provider: any) => <option key={provider.id} value={provider.id}>{provider.name}</option>)}</AppSelect></label>
          <label><span className="mb-2 block text-sm font-medium">الحارس الخارجي</span><AppSelect className="input" value={form.workerId} onChange={(event) => setForm({ ...form, workerId: event.target.value })}><option value="">غير محدد</option>{workers.map((worker: any) => <option key={worker.id} value={worker.id}>{worker.employeeNo} - {worker.fullName}</option>)}</AppSelect></label>
          <label><span className="mb-2 block text-sm font-medium">الخصومات</span><input type="number" step="0.01" className="input" value={form.deductions} onChange={(event) => setForm({ ...form, deductions: Number(event.target.value) })} /></label>
          <LocalizedDateField label="بداية الفترة" value={form.periodStart} onChange={(periodStart) => setForm({ ...form, periodStart })} required />
          <LocalizedDateField label="نهاية الفترة" value={form.periodEnd} onChange={(periodEnd) => setForm({ ...form, periodEnd })} required />
          <div className="hidden lg:block" />
          <label className="lg:col-span-2"><span className="mb-2 block text-sm font-medium">وصف الاستحقاق *</span><input required className="input" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
          <label><span className="mb-2 block text-sm font-medium">الكمية *</span><input required type="number" step="0.01" className="input" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: Number(event.target.value) })} /></label>
          <label><span className="mb-2 block text-sm font-medium">السعر *</span><input required type="number" step="0.01" className="input" value={form.rate} onChange={(event) => setForm({ ...form, rate: Number(event.target.value) })} /></label>
          <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-3"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>إلغاء</button><button className="btn-primary" disabled={create.isPending}>حفظ التسوية</button></div>
        </form>
      </Modal>
      <PdfModal open={pdf.open} onClose={pdf.close} url={pdf.url} fileName={pdf.fileName} title={pdf.title} onPrint={() => pdf.printUrl()} />
    </>
  );
}
