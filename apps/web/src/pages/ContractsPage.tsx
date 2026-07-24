import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, Eye, MapPin, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { AppSelect } from '../components/ui/FormControls';
import { ActionButton } from '../components/ui/ActionButton';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable';
import { DocumentActions } from '../components/ui/DocumentActions';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { LocalizedDateField } from '../components/ui/LocalizedDateField';
import { PdfModal } from '../components/ui/PdfModal';
import { RecordDetailsModal } from '../components/ui/RecordDetailsModal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useDocumentPdf } from '../hooks/useDocumentPdf';
import { getCurrentIntlLocale } from '../utils/locale';

const initialForm = {
  clientId: '',
  title: '',
  startDate: '',
  endDate: '',
  billingCycle: 'MONTHLY',
  contractValue: '0',
  terms: '',
};

export function ContractsPage() {
  const queryClient = useQueryClient();
  const pdf = useDocumentPdf();
  const [createOpen, setCreateOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selected, setSelected] = useState<any>();
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [form, setForm] = useState(initialForm);

  const { data: contracts = [], isLoading } = useQuery({
    queryKey: ['contracts'],
    queryFn: () => api.get('/contracts').then((response) => response.data),
  });

  const { data: clients = [] } = useQuery({
    queryKey: ['clients-options'],
    queryFn: () => api.get('/clients', { params: { pageSize: 100 } }).then((response) => response.data.data),
  });

  const create = useMutation({
    mutationFn: () => api.post('/contracts', {
      clientId: form.clientId,
      title: form.title,
      startDate: form.startDate,
      endDate: form.endDate,
      billingCycle: form.billingCycle,
      contractValue: Number(form.contractValue),
      terms: form.terms || undefined,
    }),
    onSuccess: () => {
      toast.success('تم إنشاء العقد.');
      setCreateOpen(false);
      setForm(initialForm);
      void queryClient.invalidateQueries({ queryKey: ['contracts'] });
    },
    onError: (error: any) => toast.error(error.response?.data?.message ?? 'تعذر إنشاء العقد.'),
  });

  const showDetails = async (contractId: string) => {
    setDetailsOpen(true);
    setDetailsLoading(true);
    setSelected(undefined);
    try {
      const response = await api.get(`/contracts/${contractId}`);
      setSelected(response.data);
    } catch (error: any) {
      setDetailsOpen(false);
      toast.error(error.response?.data?.message ?? 'تعذر تحميل تفاصيل العقد.');
    } finally {
      setDetailsLoading(false);
    }
  };

  const columns: DataTableColumn<any>[] = [
    { key: 'contract', header: 'العقد', cell: (contract) => <div><div className="font-extrabold text-primary-500">{contract.number}</div><div className="text-xs muted">{contract.title}</div></div> },
    { key: 'client', header: 'العميل', cell: (contract) => contract.client.name },
    { key: 'period', header: 'مدة العقد', cell: (contract) => <div><div className="flex items-center gap-1"><CalendarClock size={15} />{new Date(contract.startDate).toLocaleDateString(getCurrentIntlLocale())}</div><div className="text-xs muted">حتى {new Date(contract.endDate).toLocaleDateString(getCurrentIntlLocale())}</div></div> },
    { key: 'sites', header: 'المواقع', cell: (contract) => <div className="flex items-center gap-1"><MapPin size={15} />{contract._count.sites}</div> },
    { key: 'value', header: 'القيمة', cell: (contract) => `${Number(contract.contractValue).toLocaleString(getCurrentIntlLocale(), { minimumFractionDigits: 2 })} ر.س` },
    { key: 'invoices', header: 'الفواتير', cell: (contract) => contract._count.invoices },
    { key: 'status', header: 'الحالة', cell: (contract) => <StatusBadge status={contract.status} /> },
    { key: 'actions', header: 'الإجراءات', cell: (contract) => <div className="action-group"><ActionButton label="عرض تفاصيل العقد" onAction={() => showDetails(contract.id)}><Eye size={17} /></ActionButton><DocumentActions entityType="CONTRACT" entityId={contract.id} onPreview={(type, id) => pdf.preview(type, id, 'معاينة العقد PDF')} onDownload={(type, id) => pdf.download(type, id)} onPrint={(type, id) => pdf.print(type, id)} /></div> },
  ];

  return (
    <>
      <PageHeader
        title="العقود"
        subtitle="العقود ومواقع الخدمة والملحقات والتجديدات"
        action={(
          <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)} aria-label="إنشاء عقد جديد">
            <Plus size={18} /> عقد جديد
          </button>
        )}
      />

      <DataTable
        rows={contracts}
        columns={columns}
        rowKey={(contract) => contract.id}
        isLoading={isLoading}
        pageSize={8}
        minWidth={1080}
        emptyTitle="لا توجد عقود"
        emptyDescription="أنشئ عقدًا جديدًا واربطه بالعميل ومواقع الخدمة."
        emptyAction={<button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}><Plus size={17} /> إنشاء عقد</button>}
        recordLabel="عقد"
      />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="إنشاء عقد جديد" width="max-w-3xl">
        <form onSubmit={(event) => { event.preventDefault(); create.mutate(); }} className="grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className="mb-2 block text-sm font-medium">العميل *</span><AppSelect required className="input" value={form.clientId} onChange={(event) => setForm({ ...form, clientId: event.target.value })}><option value="">اختر العميل</option>{clients.map((client: any) => <option key={client.id} value={client.id}>{client.name}</option>)}</AppSelect></label>
          <label className="sm:col-span-2"><span className="mb-2 block text-sm font-medium">عنوان العقد *</span><input required className="input" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
          <LocalizedDateField label="تاريخ البداية" value={form.startDate} onChange={(startDate) => setForm({ ...form, startDate })} required />
          <LocalizedDateField label="تاريخ النهاية" value={form.endDate} onChange={(endDate) => setForm({ ...form, endDate })} required />
          <label><span className="mb-2 block text-sm font-medium">دورة الفوترة</span><AppSelect className="input" value={form.billingCycle} onChange={(event) => setForm({ ...form, billingCycle: event.target.value })}><option value="MONTHLY">شهري</option><option value="WEEKLY">أسبوعي</option><option value="BIWEEKLY">كل أسبوعين</option><option value="QUARTERLY">ربع سنوي</option><option value="YEARLY">سنوي</option></AppSelect></label>
          <label><span className="mb-2 block text-sm font-medium">قيمة العقد *</span><input required min="0" type="number" step="0.01" className="input" value={form.contractValue} onChange={(event) => setForm({ ...form, contractValue: event.target.value })} /></label>
          <label className="sm:col-span-2"><span className="mb-2 block text-sm font-medium">الشروط والملاحظات</span><textarea className="input min-h-28" value={form.terms} onChange={(event) => setForm({ ...form, terms: event.target.value })} /></label>
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setCreateOpen(false)}>إلغاء</button><button className="btn-primary" disabled={create.isPending}>حفظ العقد</button></div>
        </form>
      </Modal>

      <RecordDetailsModal
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title="تفاصيل العقد"
        fields={detailsLoading || !selected ? [{ label: 'الحالة', value: 'جارٍ التحميل...', wide: true }] : [
          { label: 'رقم العقد', value: selected.number },
          { label: 'الحالة', value: <StatusBadge status={selected.status} /> },
          { label: 'العميل', value: selected.client?.name },
          { label: 'دورة الفوترة', value: selected.billingCycle },
          { label: 'تاريخ البداية', value: new Date(selected.startDate).toLocaleDateString(getCurrentIntlLocale()) },
          { label: 'تاريخ النهاية', value: new Date(selected.endDate).toLocaleDateString(getCurrentIntlLocale()) },
          { label: 'قيمة العقد', value: `${Number(selected.contractValue).toLocaleString(getCurrentIntlLocale(), { minimumFractionDigits: 2 })} ر.س` },
          { label: 'عدد المواقع', value: selected.sites?.length ?? 0 },
          { label: 'العنوان', value: selected.title, wide: true },
          { label: 'الشروط', value: selected.terms || '-', wide: true },
        ]}
      />

      <PdfModal open={pdf.open} onClose={pdf.close} url={pdf.url} fileName={pdf.fileName} title={pdf.title} onPrint={() => pdf.printUrl()} />
    </>
  );
}
