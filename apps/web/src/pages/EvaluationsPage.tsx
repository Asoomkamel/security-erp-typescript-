import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, RefreshCcw, ShieldCheck, Star, UserRoundCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { AppSelect } from '../components/ui/FormControls';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable';
import { LocalizedDateField } from '../components/ui/LocalizedDateField';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SummaryCard } from '../components/ui/SummaryCard';
import { formatLocalizedDate } from '../utils/locale';

const scoreLabels: Record<string, string> = {
  punctuality: 'الالتزام',
  appearance: 'المظهر',
  conduct: 'السلوك',
  instructionCompliance: 'اتباع التعليمات',
  responsiveness: 'الاستجابة',
};

export function EvaluationsPage() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ workerId: '', serviceConfirmationId: '', evaluationDate: '', punctuality: '5', appearance: '5', conduct: '5', instructionCompliance: '5', responsiveness: '5', comments: '', replacementRequested: false });
  const { data: evaluations = [], isLoading } = useQuery({ queryKey: ['evaluations'], queryFn: () => api.get('/evaluations').then((response) => response.data) });
  const { data: workers = [] } = useQuery({ queryKey: ['workers'], queryFn: () => api.get('/workers').then((response) => response.data) });
  const { data: confirmations = [] } = useQuery({ queryKey: ['confirmations'], queryFn: () => api.get('/service-confirmations').then((response) => response.data) });
  const create = useMutation({
    mutationFn: () => api.post('/evaluations', {
      ...form,
      serviceConfirmationId: form.serviceConfirmationId || undefined,
      punctuality: Number(form.punctuality),
      appearance: Number(form.appearance),
      conduct: Number(form.conduct),
      instructionCompliance: Number(form.instructionCompliance),
      responsiveness: Number(form.responsiveness),
      comments: form.comments || undefined,
    }),
    onSuccess: () => { toast.success('تم حفظ التقييم.'); setOpen(false); void queryClient.invalidateQueries({ queryKey: ['evaluations'] }); },
    onError: (error: any) => toast.error(error.response?.data?.message ?? 'تعذر حفظ التقييم.'),
  });

  const average = evaluations.length
    ? evaluations.reduce((sum: number, item: any) => sum + Number(item.overallRating ?? 0), 0) / evaluations.length
    : 0;
  const replacementCount = evaluations.filter((item: any) => item.replacementRequested).length;
  const excellentCount = evaluations.filter((item: any) => Number(item.overallRating) >= 4).length;

  const columns: DataTableColumn<any>[] = useMemo(() => [
    { key: 'worker', header: 'الحارس', cell: (item) => <div><div className="font-extrabold" style={{ color: 'var(--text-heading)' }}>{item.worker.fullName}</div><div className="text-xs muted">{item.worker.employeeNo}</div></div> },
    { key: 'date', header: 'التاريخ', cell: (item) => formatLocalizedDate(item.evaluationDate) },
    { key: 'client', header: 'العميل أو الموقع', cell: (item) => <div>{item.serviceConfirmation?.client?.name ?? '-'}<div className="text-xs muted">{item.serviceConfirmation?.site?.name ?? ''}</div></div> },
    { key: 'rating', header: 'التقييم', cell: (item) => <div className="flex items-center gap-1 text-warning"><Star size={16} fill="currentColor" /> {Number(item.overallRating).toFixed(1)} / 5</div> },
    { key: 'replacement', header: 'طلب استبدال', cell: (item) => <StatusBadge status={item.replacementRequested ? 'REJECTED' : 'APPROVED'} label={item.replacementRequested ? 'مطلوب' : 'لا'} /> },
    { key: 'comments', header: 'الملاحظات', cell: (item) => item.comments ?? '-' },
  ], []);

  return (
    <>
      <PageHeader title="تقييم الحراس" subtitle="تقييمات العميل والتشغيل وطلبات الاستبدال والسجل التاريخي للأداء" action={<button className="btn-primary" onClick={() => setOpen(true)}><Plus size={18} /> تقييم جديد</button>} />

      <div className="summary-grid">
        <SummaryCard label="متوسط التقييم" value={average ? `${average.toFixed(1)} / 5` : '—'} icon={Star} tone={average >= 4 ? 'positive' : average ? 'warning' : 'neutral'} />
        <SummaryCard label="إجمالي التقييمات" value={evaluations.length} icon={UserRoundCheck} tone="neutral" />
        <SummaryCard label="تقييمات ممتازة" value={excellentCount} icon={ShieldCheck} tone="positive" />
        <SummaryCard label="طلبات استبدال" value={replacementCount} icon={RefreshCcw} tone={replacementCount ? 'danger' : 'positive'} />
      </div>

      <DataTable
        rows={evaluations}
        columns={columns}
        rowKey={(item) => item.id}
        isLoading={isLoading}
        pageSize={8}
        minWidth={900}
        emptyTitle="لا توجد تقييمات للحراس"
        emptyDescription="أضف أول تقييم بعد استلام ملاحظات العميل أو فريق التشغيل."
        emptyAction={<button type="button" className="btn-primary" onClick={() => setOpen(true)}><Plus size={17} /> إضافة تقييم</button>}
        recordLabel="تقييم"
      />

      <Modal open={open} onClose={() => setOpen(false)} title="إضافة تقييم">
        <form onSubmit={(event) => { event.preventDefault(); create.mutate(); }} className="grid gap-4 sm:grid-cols-2">
          <label className="field-block"><span className="field-label">الحارس *</span><AppSelect required className="input" value={form.workerId} onChange={(event) => setForm({ ...form, workerId: event.target.value })}><option value="">اختر الحارس</option>{workers.map((worker: any) => <option key={worker.id} value={worker.id}>{worker.fullName}</option>)}</AppSelect></label>
          <label className="field-block"><span className="field-label">إثبات الخدمة</span><AppSelect className="input" value={form.serviceConfirmationId} onChange={(event) => setForm({ ...form, serviceConfirmationId: event.target.value })}><option value="">بدون ربط</option>{confirmations.map((item: any) => <option key={item.id} value={item.id}>{item.client.name} — {formatLocalizedDate(item.periodStart)}</option>)}</AppSelect></label>
          <LocalizedDateField label="تاريخ التقييم" value={form.evaluationDate} onChange={(evaluationDate) => setForm({ ...form, evaluationDate })} required />
          {['punctuality','appearance','conduct','instructionCompliance','responsiveness'].map((key) => <label className="field-block" key={key}><span className="field-label">{scoreLabels[key]}</span><AppSelect className="input" value={(form as any)[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })}>{[5,4,3,2,1].map((value) => <option key={value} value={value}>{value}</option>)}</AppSelect></label>)}
          <label className="field-block sm:col-span-2"><span className="field-label">الملاحظات</span><textarea className="input" value={form.comments} onChange={(event) => setForm({ ...form, comments: event.target.value })} /></label>
          <label className="toggle-row sm:col-span-2"><div><div className="toggle-label">طلب استبدال الحارس</div><div className="toggle-description">فعّل هذا الخيار عند وجود مبرر تشغيلي للاستبدال.</div></div><input type="checkbox" checked={form.replacementRequested} onChange={(event) => setForm({ ...form, replacementRequested: event.target.checked })} /><span className="toggle-track"><span className="toggle-thumb" /></span></label>
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>إلغاء</button><button className="btn-primary" disabled={create.isPending}>حفظ</button></div>
        </form>
      </Modal>
    </>
  );
}
