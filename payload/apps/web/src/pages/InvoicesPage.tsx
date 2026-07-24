import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Banknote, Eye, Plus, ReceiptText } from 'lucide-react';
import { useMemo, useState } from 'react';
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
import { localizedEnumLabel } from '../i18n/legacy-translations';
import { useUiStore } from '../stores/ui-store';
import { getCurrentIntlLocale } from '../utils/locale';

const today = () => new Date().toISOString().slice(0, 10);
const initialForm = {
  type: 'SALES', clientId: '', contractId: '', issueDate: today(), dueDate: '', notes: '',
  description: 'خدمات حراسة أمنية', quantity: '1', unit: 'خدمة', unitPrice: '0', taxRate: '15',
};

export function InvoicesPage() {
  const locale = useUiStore((state) => state.locale);
  const queryClient = useQueryClient();
  const pdf = useDocumentPdf();
  const [createOpen, setCreateOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [selected, setSelected] = useState<any>();
  const [form, setForm] = useState(initialForm);
  const [payment, setPayment] = useState({ amount: '', paidAt: today(), method: 'BANK_TRANSFER', reference: '' });

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ['invoices'],
    queryFn: () => api.get('/invoices').then((response) => response.data),
  });
  const { data: clients = [] } = useQuery({
    queryKey: ['clients-options'],
    queryFn: () => api.get('/clients', { params: { pageSize: 100 } }).then((response) => response.data.data),
  });
  const { data: contracts = [] } = useQuery({
    queryKey: ['contracts-options'],
    queryFn: () => api.get('/contracts').then((response) => response.data),
  });

  const filteredContracts = useMemo(
    () => contracts.filter((contract: any) => !form.clientId || contract.clientId === form.clientId),
    [contracts, form.clientId],
  );

  const create = useMutation({
    mutationFn: () => api.post('/invoices', {
      type: form.type,
      clientId: form.clientId || undefined,
      contractId: form.contractId || undefined,
      issueDate: form.issueDate,
      dueDate: form.dueDate || undefined,
      notes: form.notes || undefined,
      items: [{
        description: form.description,
        quantity: Number(form.quantity),
        unit: form.unit,
        unitPrice: Number(form.unitPrice),
        taxRate: Number(form.taxRate),
      }],
    }),
    onSuccess: () => {
      toast.success('تم إنشاء الفاتورة.');
      setCreateOpen(false);
      setForm({ ...initialForm, issueDate: today() });
      void queryClient.invalidateQueries({ queryKey: ['invoices'] });
    },
    onError: (error: any) => toast.error(error.response?.data?.message ?? 'تعذر إنشاء الفاتورة.'),
  });

  const recordPayment = useMutation({
    mutationFn: () => api.post(`/invoices/${selected.id}/payments`, {
      amount: Number(payment.amount), paidAt: payment.paidAt, method: payment.method, reference: payment.reference || undefined,
    }),
    onSuccess: () => {
      toast.success('تم تسجيل الدفعة.');
      setPaymentOpen(false);
      setPayment({ amount: '', paidAt: today(), method: 'BANK_TRANSFER', reference: '' });
      void queryClient.invalidateQueries({ queryKey: ['invoices'] });
    },
    onError: (error: any) => toast.error(error.response?.data?.message ?? 'تعذر تسجيل الدفعة.'),
  });

  const showDetails = async (invoiceId: string) => {
    setDetailsOpen(true);
    setSelected(undefined);
    try {
      const response = await api.get(`/invoices/${invoiceId}`);
      setSelected(response.data);
    } catch (error: any) {
      setDetailsOpen(false);
      toast.error(error.response?.data?.message ?? 'تعذر تحميل تفاصيل الفاتورة.');
    }
  };

  const openPayment = (invoice: any) => {
    setSelected(invoice);
    setPayment({ ...payment, amount: String(Math.max(0, Number(invoice.grandTotal) - Number(invoice.paidAmount)).toFixed(2)) });
    setPaymentOpen(true);
  };

  const columns: DataTableColumn<any>[] = [
    {
      key: 'invoice',
      header: 'الفاتورة',
      cell: (invoice) => (
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-primary-500/10 p-2 text-primary-500">
            <ReceiptText size={17} />
          </div>
          <div>
            <div className="font-semibold text-primary-500">{invoice.number}</div>
            <div className="text-xs muted">{invoice._count?.items ?? 0} بند</div>
          </div>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'النوع',
      cell: (invoice) => localizedEnumLabel(invoice.type, locale),
    },
    {
      key: 'client',
      header: 'العميل / العقد',
      cell: (invoice) => (
        <>
          {invoice.client?.name ?? '-'}
          <div className="text-xs muted">{invoice.contract?.number ?? ''}</div>
        </>
      ),
    },
    {
      key: 'issueDate',
      header: 'الإصدار',
      cell: (invoice) => new Date(invoice.issueDate).toLocaleDateString(getCurrentIntlLocale()),
    },
    {
      key: 'dueDate',
      header: 'الاستحقاق',
      cell: (invoice) => invoice.dueDate
        ? new Date(invoice.dueDate).toLocaleDateString(getCurrentIntlLocale())
        : '-',
    },
    {
      key: 'total',
      header: 'الإجمالي',
      cell: (invoice) => `${Number(invoice.grandTotal).toLocaleString(getCurrentIntlLocale(), { minimumFractionDigits: 2 })} ر.س`,
    },
    {
      key: 'paid',
      header: 'المدفوع',
      cell: (invoice) => `${Number(invoice.paidAmount).toLocaleString(getCurrentIntlLocale(), { minimumFractionDigits: 2 })} ر.س`,
    },
    {
      key: 'status',
      header: 'الحالة',
      cell: (invoice) => <StatusBadge status={invoice.status} />,
    },
    {
      key: 'actions',
      header: 'الإجراءات',
      cell: (invoice) => {
        const entityType = invoice.type === 'PURCHASE' ? 'PURCHASE_INVOICE' : 'SALES_INVOICE';
        return (
          <div className="action-group">
            <ActionButton label="عرض تفاصيل الفاتورة" onAction={() => showDetails(invoice.id)}>
              <Eye size={17} />
            </ActionButton>
            <ActionButton
              label="تسجيل دفعة"
              tone="success"
              disabled={['PAID', 'CANCELLED'].includes(invoice.status)}
              onAction={() => openPayment(invoice)}
            >
              <Banknote size={17} />
            </ActionButton>
            <DocumentActions
              entityType={entityType}
              entityId={invoice.id}
              onPreview={(type, id) => pdf.preview(type, id, 'معاينة الفاتورة PDF')}
              onDownload={(type, id) => pdf.download(type, id)}
              onPrint={(type, id) => pdf.print(type, id)}
            />
          </div>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        title="الفواتير والتحصيل"
        subtitle="فواتير المبيعات والمشتريات والمدفوعات والمستندات الرسمية"
        action={<button type="button" className="btn-primary" onClick={() => setCreateOpen(true)} aria-label="إنشاء فاتورة جديدة"><Plus size={18} /> فاتورة جديدة</button>}
      />
      <DataTable
        rows={invoices}
        columns={columns}
        rowKey={(invoice) => invoice.id}
        isLoading={isLoading}
        pageSize={8}
        minWidth={1220}
        recordLabel="فاتورة"
        emptyTitle="لا توجد فواتير"
        emptyDescription="أنشئ فاتورة جديدة أو أنشئها من إثبات خدمة معتمد."
        emptyAction={(
          <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
            <Plus size={17} />
            إنشاء فاتورة
          </button>
        )}
      />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="إنشاء فاتورة جديدة" width="max-w-4xl">
        <form onSubmit={(event) => { event.preventDefault(); create.mutate(); }} className="grid gap-4 sm:grid-cols-2">
          <label><span className="mb-2 block text-sm font-medium">نوع الفاتورة *</span><AppSelect className="input" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}><option value="SALES">مبيعات</option><option value="PURCHASE">مشتريات</option></AppSelect></label>
          <label><span className="mb-2 block text-sm font-medium">العميل</span><AppSelect className="input" value={form.clientId} onChange={(event) => setForm({ ...form, clientId: event.target.value, contractId: '' })}><option value="">بدون عميل</option>{clients.map((client: any) => <option key={client.id} value={client.id}>{client.name}</option>)}</AppSelect></label>
          <label><span className="mb-2 block text-sm font-medium">العقد</span><AppSelect className="input" value={form.contractId} onChange={(event) => setForm({ ...form, contractId: event.target.value })}><option value="">بدون عقد</option>{filteredContracts.map((contract: any) => <option key={contract.id} value={contract.id}>{contract.number} — {contract.title}</option>)}</AppSelect></label>
          <LocalizedDateField label="تاريخ الإصدار" value={form.issueDate} onChange={(issueDate) => setForm({ ...form, issueDate })} required />
          <LocalizedDateField label="تاريخ الاستحقاق" value={form.dueDate} onChange={(dueDate) => setForm({ ...form, dueDate })} />
          <label className="sm:col-span-2"><span className="mb-2 block text-sm font-medium">وصف البند *</span><input required className="input" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
          <label><span className="mb-2 block text-sm font-medium">الكمية *</span><input required min="0.001" type="number" step="0.01" className="input" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} /></label>
          <label><span className="mb-2 block text-sm font-medium">الوحدة *</span><input required className="input" value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} /></label>
          <label><span className="mb-2 block text-sm font-medium">سعر الوحدة *</span><input required min="0" type="number" step="0.01" className="input" value={form.unitPrice} onChange={(event) => setForm({ ...form, unitPrice: event.target.value })} /></label>
          <label><span className="mb-2 block text-sm font-medium">الضريبة %</span><input min="0" type="number" step="0.01" className="input" value={form.taxRate} onChange={(event) => setForm({ ...form, taxRate: event.target.value })} /></label>
          <label className="sm:col-span-2"><span className="mb-2 block text-sm font-medium">ملاحظات</span><textarea className="input min-h-24" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label>
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setCreateOpen(false)}>إلغاء</button><button className="btn-primary" disabled={create.isPending}>حفظ الفاتورة</button></div>
        </form>
      </Modal>

      <Modal open={paymentOpen} onClose={() => setPaymentOpen(false)} title="تسجيل دفعة">
        <form onSubmit={(event) => { event.preventDefault(); recordPayment.mutate(); }} className="grid gap-4 sm:grid-cols-2">
          <label><span className="mb-2 block text-sm font-medium">المبلغ *</span><input required min="0.01" type="number" step="0.01" className="input" value={payment.amount} onChange={(event) => setPayment({ ...payment, amount: event.target.value })} /></label>
          <LocalizedDateField label="تاريخ الدفع" value={payment.paidAt} onChange={(paidAt) => setPayment({ ...payment, paidAt })} required />
          <label><span className="mb-2 block text-sm font-medium">طريقة الدفع *</span><AppSelect className="input" value={payment.method} onChange={(event) => setPayment({ ...payment, method: event.target.value })}><option value="BANK_TRANSFER">تحويل بنكي</option><option value="CASH">نقدي</option><option value="CARD">بطاقة</option><option value="CHEQUE">شيك</option></AppSelect></label>
          <label><span className="mb-2 block text-sm font-medium">المرجع</span><input className="input" value={payment.reference} onChange={(event) => setPayment({ ...payment, reference: event.target.value })} /></label>
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setPaymentOpen(false)}>إلغاء</button><button className="btn-primary" disabled={recordPayment.isPending}>حفظ الدفعة</button></div>
        </form>
      </Modal>

      <RecordDetailsModal
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title="تفاصيل الفاتورة"
        fields={!selected ? [{ label: 'الحالة', value: 'جارٍ التحميل...', wide: true }] : [
          { label: 'رقم الفاتورة', value: selected.number },
          { label: 'الحالة', value: <StatusBadge status={selected.status} /> },
          { label: 'العميل', value: selected.client?.name ?? '-' },
          { label: 'العقد', value: selected.contract?.number ?? '-' },
          { label: 'الإجمالي', value: `${Number(selected.grandTotal).toLocaleString(getCurrentIntlLocale(), { minimumFractionDigits: 2 })} ر.س` },
          { label: 'المدفوع', value: `${Number(selected.paidAmount).toLocaleString(getCurrentIntlLocale(), { minimumFractionDigits: 2 })} ر.س` },
          { label: 'تاريخ الإصدار', value: new Date(selected.issueDate).toLocaleDateString(getCurrentIntlLocale()) },
          { label: 'تاريخ الاستحقاق', value: selected.dueDate ? new Date(selected.dueDate).toLocaleDateString(getCurrentIntlLocale()) : '-' },
          { label: 'عدد البنود', value: selected.items?.length ?? 0 },
          { label: 'عدد الدفعات', value: selected.payments?.length ?? 0 },
          { label: 'الملاحظات', value: selected.notes || '-', wide: true },
        ]}
      >
        {selected?.payments?.length ? (
          <div className="mt-5">
            <h3 className="mb-3 card-title">إيصالات الدفعات</h3>
            <div className="space-y-2">
              {selected.payments.map((item: any) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                  <div><div className="font-semibold">{item.number}</div><div className="text-xs muted">{new Date(item.paidAt).toLocaleDateString(getCurrentIntlLocale())} — {item.method}</div></div>
                  <div className="font-semibold">{Number(item.amount).toLocaleString(getCurrentIntlLocale(), { minimumFractionDigits: 2 })} ر.س</div>
                  <DocumentActions entityType="PAYMENT" entityId={item.id} onPreview={(type, id) => pdf.preview(type, id, 'معاينة إيصال الدفعة PDF')} onDownload={(type, id) => pdf.download(type, id)} onPrint={(type, id) => pdf.print(type, id)} />
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </RecordDetailsModal>

      <PdfModal open={pdf.open} onClose={pdf.close} url={pdf.url} fileName={pdf.fileName} title={pdf.title} onPrint={() => pdf.printUrl()} />
    </>
  );
}
