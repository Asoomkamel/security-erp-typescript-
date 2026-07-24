import { zodResolver } from '@hookform/resolvers/zod';
import { WorkerInputSchema, type WorkerInput } from '@security-erp/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, Eye, Pencil, Plus, Search, ShieldCheck, UserRound, UserRoundCheck, UserRoundX } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { api } from '../api/client';
import { AppSelect } from '../components/ui/FormControls';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable';
import { ActionButton } from '../components/ui/ActionButton';
import { LocalizedDateField } from '../components/ui/LocalizedDateField';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { RecordDetailsModal } from '../components/ui/RecordDetailsModal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SummaryCard } from '../components/ui/SummaryCard';
import { formatLocalizedDate, getCurrentIntlLocale } from '../utils/locale';

const paymentLabels: Record<string, string> = {
  HOURLY: 'بالساعة', PER_SHIFT: 'بالوردية', DAILY: 'يومي', WEEKLY: 'أسبوعي', BIWEEKLY: 'كل أسبوعين', MONTHLY: 'شهري', PER_TASK: 'لكل مهمة', FIXED_CONTRACT: 'عقد ثابت',
};
const typeLabels: Record<string, string> = { EMPLOYEE: 'موظف داخلي', INTERNAL_GUARD: 'حارس داخلي', EXTERNAL_GUARD: 'حارس خارجي', SUPPLIER_GUARD: 'حارس مورد' };
const emptyWorker: WorkerInput = { fullName: '', nationalId: '', workerType: 'INTERNAL_GUARD', paymentFrequency: 'MONTHLY', payRate: 0, phone: '', email: '', licenseNumber: '', licenseExpiry: '', providerId: '' };

export function WorkersPage() {
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string>();
  const [selected, setSelected] = useState<any>();
  const queryClient = useQueryClient();

  const { data = [], isLoading } = useQuery({ queryKey: ['workers', query, type], queryFn: () => api.get('/workers', { params: { q: query, type: type || undefined } }).then((response) => response.data) });
  const { data: providers = [] } = useQuery({ queryKey: ['providers-options'], queryFn: () => api.get('/providers').then((response) => response.data) });
  const form = useForm<WorkerInput>({ resolver: zodResolver(WorkerInputSchema), defaultValues: emptyWorker });
  const licenseExpiry = form.watch('licenseExpiry') ?? '';

  const save = useMutation({
    mutationFn: (values: WorkerInput) => {
      const payload = { ...values, nationalId: values.nationalId || undefined, phone: values.phone || undefined, email: values.email || undefined, licenseNumber: values.licenseNumber || undefined, licenseExpiry: values.licenseExpiry || undefined, providerId: values.providerId || undefined };
      return editingId ? api.patch(`/workers/${editingId}`, payload) : api.post('/workers', payload);
    },
    onSuccess: () => {
      toast.success(editingId ? 'تم تحديث السجل.' : 'تم إنشاء السجل.');
      setFormOpen(false); setEditingId(undefined); form.reset(emptyWorker);
      void queryClient.invalidateQueries({ queryKey: ['workers'] });
    },
    onError: (error: any) => toast.error(error.response?.data?.message ?? 'تعذر حفظ السجل.'),
  });

  const loadWorker = async (id: string) => api.get(`/workers/${id}`).then((response) => response.data);
  const showDetails = async (id: string) => {
    setDetailsOpen(true); setSelected(undefined);
    try { setSelected(await loadWorker(id)); }
    catch (error: any) { setDetailsOpen(false); toast.error(error.response?.data?.message ?? 'تعذر تحميل تفاصيل العامل.'); }
  };
  const editWorker = async (id: string) => {
    try {
      const worker = await loadWorker(id);
      setEditingId(id);
      form.reset({
        fullName: worker.fullName ?? '', nationalId: worker.nationalId ?? '', workerType: worker.workerType, paymentFrequency: worker.paymentFrequency, payRate: Number(worker.payRate ?? 0), phone: worker.phone ?? '', email: worker.email ?? '', licenseNumber: worker.licenseNumber ?? '', licenseExpiry: worker.licenseExpiry ? String(worker.licenseExpiry).slice(0, 10) : '', providerId: worker.providerId ?? '',
      });
      setFormOpen(true);
    } catch (error: any) { toast.error(error.response?.data?.message ?? 'تعذر تحميل بيانات العامل للتعديل.'); }
  };

  const today = new Date();
  const expiringSoon = data.filter((worker: any) => {
    if (!worker.licenseExpiry) return false;
    const diff = new Date(worker.licenseExpiry).getTime() - today.getTime();
    return diff >= 0 && diff <= 1000 * 60 * 60 * 24 * 60;
  }).length;
  const activeCount = data.filter((worker: any) => worker.status === 'ACTIVE').length;
  const leaveCount = data.filter((worker: any) => worker.status === 'ON_LEAVE').length;
  const supplierCount = data.filter((worker: any) => worker.workerType === 'SUPPLIER_GUARD').length;

  const columns: DataTableColumn<any>[] = useMemo(() => [
    { key: 'select', header: <input type="checkbox" aria-label="تحديد الكل" />, cell: () => <input type="checkbox" aria-label="تحديد السجل" /> },
    {
      key: 'worker', header: 'العامل', cell: (worker) => (
        <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-full bg-primary-500/10 text-primary-500"><UserRound size={20} /></div><div><div className="font-extrabold" style={{ color: 'var(--text-heading)' }}>{worker.fullName}</div><div className="text-xs muted">{worker.employeeNo}</div></div></div>
      ),
    },
    { key: 'type', header: 'النوع', cell: (worker) => <div><div className="flex items-center gap-2"><ShieldCheck size={16} className="text-primary-500" />{typeLabels[worker.workerType] ?? worker.workerType}</div>{worker.provider ? <div className="text-xs muted">{worker.provider.name}</div> : null}</div> },
    { key: 'site', header: 'الموقع الحالي', cell: (worker) => worker.schedules?.[0]?.site?.name ?? <span className="muted">غير مخصص حاليًا</span> },
    { key: 'pay', header: 'نمط الأجر', cell: (worker) => <div>{paymentLabels[worker.paymentFrequency]}<div className="text-xs muted">{Number(worker.payRate).toLocaleString(getCurrentIntlLocale())} ر.س</div></div> },
    { key: 'license', header: 'الرخصة', cell: (worker) => worker.licenseNumber ? <div><div className="flex items-center gap-1"><BadgeCheck size={15} className="text-success" />{worker.licenseNumber}</div><div className="text-xs muted">{worker.licenseExpiry ? formatLocalizedDate(worker.licenseExpiry) : '-'}</div></div> : <span className="muted">غير مسجلة</span> },
    { key: 'status', header: 'الحالة', cell: (worker) => <StatusBadge status={worker.status} /> },
    { key: 'actions', header: 'الإجراءات', cell: (worker) => <div className="action-group"><ActionButton label="عرض تفاصيل العامل" onAction={() => showDetails(worker.id)}><Eye size={17} /></ActionButton><ActionButton label="تعديل العامل" onAction={() => editWorker(worker.id)}><Pencil size={17} /></ActionButton></div> },
  ], []);

  return (
    <>
      <PageHeader title="الموظفون والحراس" subtitle="العمالة الداخلية والخارجية وشركات التوريد واتفاقيات الأجور" action={<button type="button" className="btn-primary" onClick={() => { setEditingId(undefined); form.reset(emptyWorker); setFormOpen(true); }}><Plus size={18} /> إضافة سجل</button>} />

      <div className="summary-grid">
        <SummaryCard label="حراس وموظفون نشطون" value={activeCount} icon={UserRoundCheck} tone="positive" />
        <SummaryCard label="في إجازة" value={leaveCount} icon={UserRoundX} tone={leaveCount ? 'warning' : 'positive'} />
        <SummaryCard label="حراس موردون" value={supplierCount} icon={ShieldCheck} tone="info" />
        <SummaryCard label="رخص تنتهي قريبًا" value={expiringSoon} icon={BadgeCheck} tone={expiringSoon ? 'warning' : 'positive'} />
      </div>

      <section className="card mb-6 flex flex-wrap gap-3">
        <div className="relative w-full sm:min-w-64 sm:flex-1"><Search className="absolute top-1/2 -translate-y-1/2 muted rtl:right-3 ltr:left-3" size={18} /><input className="input rtl:pr-10 ltr:pl-10" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="بحث بالاسم أو الرقم..." /></div>
        <AppSelect className="input w-full sm:w-auto sm:min-w-48" value={type} onChange={(event) => setType(event.target.value)}><option value="">كل الأنواع</option><option value="EMPLOYEE">موظفون</option><option value="INTERNAL_GUARD">حراس داخليون</option><option value="EXTERNAL_GUARD">حراس خارجيون</option><option value="SUPPLIER_GUARD">حراس موردون</option></AppSelect>
      </section>

      <DataTable
        rows={data}
        columns={columns}
        rowKey={(worker) => worker.id}
        isLoading={isLoading}
        pageSize={9}
        minWidth={1120}
        emptyTitle="لا توجد سجلات موظفين أو حراس"
        emptyDescription="أضف الموظفين والحراس الداخليين أو الخارجيين أو حراس الموردين."
        emptyAction={<button type="button" className="btn-primary" onClick={() => { setEditingId(undefined); form.reset(emptyWorker); setFormOpen(true); }}><Plus size={17} /> إضافة أول سجل</button>}
        recordLabel="سجل"
      />

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editingId ? 'تعديل بيانات العامل' : 'إضافة موظف أو حارس'}>
        <form onSubmit={form.handleSubmit((values) => save.mutate(values))} className="grid gap-4 sm:grid-cols-2">
          <label className="field-block"><span className="field-label">الاسم الكامل *</span><input className="input" {...form.register('fullName')} /></label>
          <label className="field-block"><span className="field-label">رقم الهوية</span><input className="input" {...form.register('nationalId')} /></label>
          <label className="field-block"><span className="field-label">نوع العامل *</span><AppSelect className="input" {...form.register('workerType')}><option value="EMPLOYEE">موظف داخلي</option><option value="INTERNAL_GUARD">حارس داخلي</option><option value="EXTERNAL_GUARD">حارس خارجي</option><option value="SUPPLIER_GUARD">حارس مورد</option></AppSelect></label>
          <label className="field-block"><span className="field-label">طريقة دفع الأجر *</span><AppSelect className="input" {...form.register('paymentFrequency')}><option value="HOURLY">بالساعة</option><option value="PER_SHIFT">بالوردية</option><option value="DAILY">يومي</option><option value="WEEKLY">أسبوعي</option><option value="BIWEEKLY">كل أسبوعين</option><option value="MONTHLY">شهري</option><option value="PER_TASK">لكل مهمة</option><option value="FIXED_CONTRACT">عقد ثابت</option></AppSelect></label>
          <label className="field-block"><span className="field-label">قيمة الأجر *</span><input type="number" step="0.01" className="input" {...form.register('payRate', { valueAsNumber: true })} /></label>
          <label className="field-block"><span className="field-label">شركة التوريد</span><AppSelect className="input" {...form.register('providerId')}><option value="">بدون مورد</option>{providers.map((provider: any) => <option key={provider.id} value={provider.id}>{provider.name}</option>)}</AppSelect></label>
          <label className="field-block"><span className="field-label">الهاتف</span><input className="input" {...form.register('phone')} /></label>
          <label className="field-block"><span className="field-label">البريد الإلكتروني</span><input className="input" {...form.register('email')} /></label>
          <label className="field-block"><span className="field-label">رقم رخصة الحراسة</span><input className="input" {...form.register('licenseNumber')} /></label>
          <LocalizedDateField label="انتهاء الرخصة" value={licenseExpiry} onChange={(value) => form.setValue('licenseExpiry', value)} />
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setFormOpen(false)}>إلغاء</button><button className="btn-primary" disabled={save.isPending}>{editingId ? 'حفظ التعديلات' : 'حفظ'}</button></div>
        </form>
      </Modal>

      <RecordDetailsModal
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title="تفاصيل الموظف أو الحارس"
        fields={!selected ? [{ label: 'الحالة', value: 'جارٍ التحميل...', wide: true }] : [
          { label: 'الاسم', value: selected.fullName }, { label: 'الرقم الوظيفي', value: selected.employeeNo }, { label: 'النوع', value: typeLabels[selected.workerType] ?? selected.workerType }, { label: 'الحالة', value: <StatusBadge status={selected.status} /> }, { label: 'رقم الهوية', value: selected.nationalId || '-' }, { label: 'شركة التوريد', value: selected.provider?.name || '-' }, { label: 'نمط الأجر', value: paymentLabels[selected.paymentFrequency] ?? selected.paymentFrequency }, { label: 'قيمة الأجر', value: `${Number(selected.payRate).toLocaleString(getCurrentIntlLocale())} ر.س` }, { label: 'الهاتف', value: selected.phone || '-' }, { label: 'البريد الإلكتروني', value: selected.email || '-' }, { label: 'الرخصة', value: selected.licenseNumber || '-' }, { label: 'انتهاء الرخصة', value: selected.licenseExpiry ? formatLocalizedDate(selected.licenseExpiry) : '-' },
        ]}
      />
    </>
  );
}
