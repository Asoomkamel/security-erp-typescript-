import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, FilePlus2, Plus, RefreshCw, Wand2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { AppSelect } from '../components/ui/FormControls';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable';
import { ActionButton } from '../components/ui/ActionButton';
import { DocumentActions } from '../components/ui/DocumentActions';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { LocalizedDateField } from '../components/ui/LocalizedDateField';
import { PdfModal } from '../components/ui/PdfModal';
import { RecordDetailsModal } from '../components/ui/RecordDetailsModal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useDocumentPdf } from '../hooks/useDocumentPdf';
import { getCurrentIntlLocale } from '../utils/locale';

export function QuotationsPage() {
  const queryClient = useQueryClient();
  const pdf = useDocumentPdf();
  const [open, setOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [convertOpen, setConvertOpen] = useState(false);
  const [selected, setSelected] = useState<any>();
  const [convertDates, setConvertDates] = useState({ startDate: '', endDate: '', billingCycle: 'MONTHLY' });
  const [form, setForm] = useState({ clientId: '', title: '', validUntil: '', description: '', quantity: 1, unit: getCurrentIntlLocale() === 'ar-SA' ? 'حارس/شهر' : 'guard/month', unitPrice: 0, taxRate: 15, notes: '', terms: '' });

  const { data: quotations = [], isLoading } = useQuery({ queryKey: ['quotations'], queryFn: () => api.get('/quotations').then((response) => response.data) });
  const { data: clients = [] } = useQuery({ queryKey: ['clients-options'], queryFn: () => api.get('/clients', { params: { pageSize: 100 } }).then((response) => response.data.data) });

  const create = useMutation({
    mutationFn: () => api.post('/quotations', {
      clientId: form.clientId,
      title: form.title,
      validUntil: form.validUntil,
      notes: form.notes,
      terms: form.terms,
      items: [{ description: form.description, quantity: Number(form.quantity), unit: form.unit, unitPrice: Number(form.unitPrice), taxRate: Number(form.taxRate) }],
    }),
    onSuccess: () => { toast.success('تم إنشاء عرض السعر.'); setOpen(false); void queryClient.invalidateQueries({ queryKey: ['quotations'] }); },
    onError: (error: any) => toast.error(error.response?.data?.message ?? 'تعذر إنشاء العرض.'),
  });

  const revision = useMutation({
    mutationFn: (id: string) => api.post(`/quotations/${id}/revisions`),
    onSuccess: () => { toast.success('تم إنشاء إصدار جديد.'); void queryClient.invalidateQueries({ queryKey: ['quotations'] }); },
    onError: (error: any) => toast.error(error.response?.data?.message ?? 'تعذر إنشاء إصدار جديد.'),
  });

  const convert = useMutation({
    mutationFn: () => api.post(`/quotations/${selected.id}/convert-to-contract`, convertDates),
    onSuccess: () => {
      toast.success('تم تحويل عرض السعر إلى عقد.');
      setConvertOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['quotations'] });
      void queryClient.invalidateQueries({ queryKey: ['contracts'] });
    },
    onError: (error: any) => toast.error(error.response?.data?.message ?? 'تعذر تحويل العرض إلى عقد.'),
  });

  const showDetails = async (quotationId: string) => {
    setDetailsOpen(true);
    setSelected(undefined);
    try {
      const response = await api.get(`/quotations/${quotationId}`);
      setSelected(response.data);
    } catch (error: any) {
      setDetailsOpen(false);
      toast.error(error.response?.data?.message ?? 'تعذر تحميل تفاصيل عرض السعر.');
    }
  };

  const openConvert = (quotation: any) => {
    setSelected(quotation);
    setConvertDates({ startDate: '', endDate: '', billingCycle: 'MONTHLY' });
    setConvertOpen(true);
  };

  const columns: DataTableColumn<any>[] = [
    { key: 'number', header: 'رقم العرض', cell: (quotation) => <div><div className="font-extrabold text-primary-500">{quotation.number}</div><div className="text-xs muted">{quotation._count.items} بند</div></div> },
    { key: 'client', header: 'العميل', cell: (quotation) => quotation.client.name },
    { key: 'title', header: 'العنوان', cell: (quotation) => quotation.title },
    { key: 'revision', header: 'الإصدار', cell: (quotation) => `R${quotation.revision}` },
    { key: 'validity', header: 'الصلاحية', cell: (quotation) => new Date(quotation.validUntil).toLocaleDateString(getCurrentIntlLocale()) },
    { key: 'total', header: 'الإجمالي', cell: (quotation) => `${Number(quotation.grandTotal).toLocaleString(getCurrentIntlLocale(), { minimumFractionDigits: 2 })} ر.س` },
    { key: 'status', header: 'الحالة', cell: (quotation) => <StatusBadge status={quotation.status} /> },
    { key: 'actions', header: 'الإجراءات', cell: (quotation) => <div className="action-group"><ActionButton label="عرض تفاصيل عرض السعر" onAction={() => showDetails(quotation.id)}><Eye size={17} /></ActionButton><ActionButton label="إنشاء إصدار جديد" disabled={revision.isPending} onAction={() => revision.mutateAsync(quotation.id).then(() => undefined)}><RefreshCw size={17} /></ActionButton><ActionButton label="تحويل إلى عقد" tone="success" disabled={!['SENT', 'ACCEPTED'].includes(quotation.status)} onAction={() => openConvert(quotation)}><Wand2 size={17} /></ActionButton><DocumentActions entityType="QUOTATION" entityId={quotation.id} onPreview={(type, id) => pdf.preview(type, id, 'معاينة عرض السعر PDF')} onDownload={(type, id) => pdf.download(type, id)} onPrint={(type, id) => pdf.print(type, id)} /></div> },
  ];

  return (
    <>
      <PageHeader title="عروض الأسعار" subtitle="إنشاء العروض وإصداراتها وتحويلها إلى عقود" action={<button type="button" className="btn-primary" onClick={() => setOpen(true)} aria-label="إنشاء عرض سعر جديد"><Plus size={18} /> عرض سعر جديد</button>} />
      <DataTable
        rows={quotations}
        columns={columns}
        rowKey={(quotation) => quotation.id}
        isLoading={isLoading}
        pageSize={8}
        minWidth={1120}
        emptyTitle="لا توجد عروض أسعار"
        emptyDescription="أنشئ عرض سعر جديدًا وأضف بنود الخدمة ثم أرسله للعميل."
        emptyAction={<button type="button" className="btn-primary" onClick={() => setOpen(true)}><Plus size={17} /> إنشاء عرض سعر</button>}
        recordLabel="عرض"
      />

      <Modal open={open} onClose={() => setOpen(false)} title="عرض سعر جديد" width="max-w-4xl">
        <form onSubmit={(event) => { event.preventDefault(); create.mutate(); }} className="grid gap-4 sm:grid-cols-2">
          <label><span className="mb-2 block text-sm font-medium">العميل *</span><AppSelect className="input" required value={form.clientId} onChange={(event) => setForm({ ...form, clientId: event.target.value })}><option value="">اختر العميل</option>{clients.map((client: any) => <option key={client.id} value={client.id}>{client.name}</option>)}</AppSelect></label>
          <LocalizedDateField label="صلاحية العرض" value={form.validUntil} onChange={(validUntil) => setForm({ ...form, validUntil })} required />
          <label className="sm:col-span-2"><span className="mb-2 block text-sm font-medium">عنوان العرض *</span><input className="input" required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
          <div className="sm:col-span-2 rounded-xl border p-4" style={{ borderColor: 'var(--border)' }}>
            <div className="mb-4 flex items-center gap-2"><FilePlus2 size={18} className="text-primary-500" /><h3 className="card-title">بند الخدمة</h3></div>
            <div className="grid gap-4 md:grid-cols-5">
              <label className="md:col-span-2"><span className="mb-2 block text-sm font-medium">الوصف *</span><input className="input" required value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
              <label><span className="mb-2 block text-sm font-medium">الكمية</span><input type="number" step="0.01" className="input" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: Number(event.target.value) })} /></label>
              <label><span className="mb-2 block text-sm font-medium">الوحدة</span><input className="input" value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} /></label>
              <label><span className="mb-2 block text-sm font-medium">سعر الوحدة</span><input type="number" step="0.01" className="input" value={form.unitPrice} onChange={(event) => setForm({ ...form, unitPrice: Number(event.target.value) })} /></label>
            </div>
          </div>
          <label><span className="mb-2 block text-sm font-medium">ملاحظات</span><textarea className="input min-h-24" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label>
          <label><span className="mb-2 block text-sm font-medium">الشروط</span><textarea className="input min-h-24" value={form.terms} onChange={(event) => setForm({ ...form, terms: event.target.value })} /></label>
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>إلغاء</button><button className="btn-primary" disabled={create.isPending}>حفظ عرض السعر</button></div>
        </form>
      </Modal>

      <Modal open={convertOpen} onClose={() => setConvertOpen(false)} title="تحويل عرض السعر إلى عقد">
        <form onSubmit={(event) => { event.preventDefault(); convert.mutate(); }} className="grid gap-4 sm:grid-cols-2">
          <LocalizedDateField label="تاريخ البداية" value={convertDates.startDate} onChange={(startDate) => setConvertDates({ ...convertDates, startDate })} required />
          <LocalizedDateField label="تاريخ النهاية" value={convertDates.endDate} onChange={(endDate) => setConvertDates({ ...convertDates, endDate })} required />
          <label className="sm:col-span-2"><span className="mb-2 block text-sm font-medium">دورة الفوترة</span><AppSelect className="input" value={convertDates.billingCycle} onChange={(event) => setConvertDates({ ...convertDates, billingCycle: event.target.value })}><option value="MONTHLY">شهري</option><option value="WEEKLY">أسبوعي</option><option value="YEARLY">سنوي</option></AppSelect></label>
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setConvertOpen(false)}>إلغاء</button><button className="btn-primary" disabled={convert.isPending}>تحويل إلى عقد</button></div>
        </form>
      </Modal>

      <RecordDetailsModal
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title="تفاصيل عرض السعر"
        fields={!selected ? [{ label: 'الحالة', value: 'جارٍ التحميل...', wide: true }] : [
          { label: 'رقم العرض', value: selected.number },
          { label: 'الحالة', value: <StatusBadge status={selected.status} /> },
          { label: 'العميل', value: selected.client?.name },
          { label: 'الإصدار', value: `R${selected.revision}` },
          { label: 'الصلاحية', value: new Date(selected.validUntil).toLocaleDateString(getCurrentIntlLocale()) },
          { label: 'الإجمالي', value: `${Number(selected.grandTotal).toLocaleString(getCurrentIntlLocale(), { minimumFractionDigits: 2 })} ر.س` },
          { label: 'العنوان', value: selected.title, wide: true },
          { label: 'الملاحظات', value: selected.notes || '-', wide: true },
          { label: 'الشروط', value: selected.terms || '-', wide: true },
        ]}
      />

      <PdfModal open={pdf.open} onClose={pdf.close} url={pdf.url} fileName={pdf.fileName} title={pdf.title} onPrint={() => pdf.printUrl()} />
    </>
  );
}
