import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FilePenLine, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { AppSelect } from '../components/ui/FormControls';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable';
import { DocumentActions } from '../components/ui/DocumentActions';
import { LocalizedDateField } from '../components/ui/LocalizedDateField';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { PdfModal } from '../components/ui/PdfModal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useDocumentPdf } from '../hooks/useDocumentPdf';
import { formatLocalizedDate, getCurrentIntlLocale } from '../utils/locale';

export function AmendmentsPage() {
  const queryClient = useQueryClient();
  const pdf = useDocumentPdf();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ contractId: '', title: '', effectiveDate: '', financialImpact: '0', reason: '', details: '' });
  const { data: amendments = [], isLoading } = useQuery({ queryKey: ['amendments'], queryFn: () => api.get('/amendments').then((response) => response.data) });
  const { data: contracts = [] } = useQuery({ queryKey: ['contracts'], queryFn: () => api.get('/contracts').then((response) => response.data) });
  const create = useMutation({
    mutationFn: () => api.post('/amendments', {
      contractId: form.contractId,
      title: form.title,
      effectiveDate: form.effectiveDate,
      financialImpact: Number(form.financialImpact),
      reason: form.reason || undefined,
      details: { summary: form.details || form.reason || form.title },
    }),
    onSuccess: () => { toast.success('تم إنشاء ملحق العقد.'); setOpen(false); void queryClient.invalidateQueries({ queryKey: ['amendments'] }); },
    onError: (error: any) => toast.error(error.response?.data?.message ?? 'تعذر إنشاء الملحق.'),
  });

  const columns: DataTableColumn<any>[] = [
    { key: 'amendment', header: 'الملحق', cell: (item) => <div className="flex items-center gap-3"><div className="summary-icon summary-neutral"><FilePenLine size={19} /></div><div><div className="font-extrabold" style={{ color: 'var(--text-heading)' }}>{item.title}</div><div className="text-xs muted">{item.number}</div></div></div> },
    { key: 'contract', header: 'العقد والعميل', cell: (item) => <div>{item.contract.number}<div className="text-xs muted">{item.contract.client.name}</div></div> },
    { key: 'date', header: 'تاريخ السريان', cell: (item) => formatLocalizedDate(item.effectiveDate) },
    { key: 'impact', header: 'الأثر المالي', cell: (item) => `${Number(item.financialImpact).toLocaleString(getCurrentIntlLocale())} ر.س` },
    { key: 'status', header: 'الحالة', cell: (item) => <StatusBadge status={item.status} /> },
    { key: 'actions', header: 'الإجراءات', cell: (item) => <DocumentActions entityType="CONTRACT_AMENDMENT" entityId={item.id} onPreview={(type, id) => pdf.preview(type, id, 'معاينة ملحق العقد PDF')} onDownload={(type, id) => pdf.download(type, id)} onPrint={(type, id) => pdf.print(type, id)} /> },
  ];

  return (
    <>
      <PageHeader title="ملحقات العقود" subtitle="توثيق الزيادات والتخفيضات والتمديدات والأثر المالي دون تعديل العقد الأصلي" action={<button className="btn-primary" onClick={() => setOpen(true)}><Plus size={18} /> ملحق جديد</button>} />
      <DataTable rows={amendments} columns={columns} rowKey={(item) => item.id} isLoading={isLoading} pageSize={8} minWidth={920} emptyTitle="لا توجد ملحقات عقود" emptyDescription="أضف ملحقًا لتوثيق أي تعديل مالي أو زمني على عقد قائم." emptyAction={<button type="button" className="btn-primary" onClick={() => setOpen(true)}><Plus size={17} /> إضافة ملحق</button>} recordLabel="ملحق" />
      <Modal open={open} onClose={() => setOpen(false)} title="إضافة ملحق عقد">
        <form onSubmit={(event) => { event.preventDefault(); create.mutate(); }} className="grid gap-4 sm:grid-cols-2">
          <label className="field-block sm:col-span-2"><span className="field-label">العقد *</span><AppSelect required className="input" value={form.contractId} onChange={(event) => setForm({ ...form, contractId: event.target.value })}><option value="">اختر عقدًا</option>{contracts.map((contract: any) => <option key={contract.id} value={contract.id}>{contract.number} — {contract.client.name}</option>)}</AppSelect></label>
          <label className="field-block"><span className="field-label">عنوان الملحق *</span><input required className="input" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
          <LocalizedDateField label="تاريخ السريان" value={form.effectiveDate} onChange={(effectiveDate) => setForm({ ...form, effectiveDate })} required />
          <label className="field-block"><span className="field-label">الأثر المالي</span><input type="number" step="0.01" className="input" value={form.financialImpact} onChange={(event) => setForm({ ...form, financialImpact: event.target.value })} /></label>
          <label className="field-block"><span className="field-label">السبب</span><input className="input" value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} /></label>
          <label className="field-block sm:col-span-2"><span className="field-label">تفاصيل التعديل</span><textarea className="input min-h-28" value={form.details} onChange={(event) => setForm({ ...form, details: event.target.value })} /></label>
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>إلغاء</button><button className="btn-primary" disabled={create.isPending}>حفظ</button></div>
        </form>
      </Modal>
      <PdfModal open={pdf.open} onClose={pdf.close} url={pdf.url} fileName={pdf.fileName} title={pdf.title} onPrint={() => pdf.printUrl()} />
    </>
  );
}
