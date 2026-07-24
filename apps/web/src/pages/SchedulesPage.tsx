import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CalendarCheck2, CalendarDays, ChevronLeft, ChevronRight, CircleX, Plus, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { AppSelect } from '../components/ui/FormControls';
import { EmptyState } from '../components/ui/EmptyState';
import { LocalizedDateTimeField } from '../components/ui/LocalizedDateField';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SummaryCard } from '../components/ui/SummaryCard';
import { useUiStore } from '../stores/ui-store';
import { formatLocalizedDate, getCurrentIntlLocale } from '../utils/locale';

const shiftClasses: Record<string, string> = {
  PLANNED: 'schedule-planned',
  CONFIRMED: 'schedule-confirmed',
  COMPLETED: 'schedule-completed',
  CANCELLED: 'schedule-cancelled',
};

export function SchedulesPage() {
  const queryClient = useQueryClient();
  const locale = useUiStore((state) => state.locale);
  const [weekOffset, setWeekOffset] = useState(0);
  const [open, setOpen] = useState(false);
  const [contractId, setContractId] = useState('');
  const [form, setForm] = useState({ siteId: '', workerId: '', startsAt: '', endsAt: '', shiftName: locale === 'ar' ? 'صباحية' : 'Morning', isReplacement: false, notes: '' });

  const week = useMemo(() => {
    const start = new Date();
    start.setDate(start.getDate() - start.getDay() + weekOffset * 7);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return { start, end, days: Array.from({ length: 7 }, (_, index) => { const day = new Date(start); day.setDate(day.getDate() + index); return day; }) };
  }, [weekOffset]);

  const { data: schedules = [], isLoading } = useQuery({
    queryKey: ['schedules', week.start.toISOString()],
    queryFn: () => api.get('/schedules', { params: { from: week.start.toISOString(), to: week.end.toISOString() } }).then((response) => response.data),
  });
  const { data: contracts = [] } = useQuery({ queryKey: ['contracts-options'], queryFn: () => api.get('/contracts').then((response) => response.data) });
  const { data: workers = [] } = useQuery({ queryKey: ['workers-options'], queryFn: () => api.get('/workers').then((response) => response.data) });
  const { data: selectedContract } = useQuery({ queryKey: ['contract-detail', contractId], enabled: Boolean(contractId), queryFn: () => api.get(`/contracts/${contractId}`).then((response) => response.data) });

  const create = useMutation({
    mutationFn: () => api.post('/schedules', { contractId, ...form, workerId: form.workerId || undefined }),
    onSuccess: () => { toast.success('تمت إضافة الوردية.'); setOpen(false); void queryClient.invalidateQueries({ queryKey: ['schedules'] }); },
    onError: (error: any) => toast.error(error.response?.data?.message?.message ?? error.response?.data?.message ?? 'يوجد تعارض أو بيانات غير صحيحة.'),
  });

  const planned = schedules.filter((item: any) => item.status === 'PLANNED').length;
  const confirmed = schedules.filter((item: any) => item.status === 'CONFIRMED').length;
  const completed = schedules.filter((item: any) => item.status === 'COMPLETED').length;
  const cancelled = schedules.filter((item: any) => item.status === 'CANCELLED').length;

  return (
    <>
      <PageHeader title="جدولة الخدمات" subtitle="تخطيط توزيع الموارد على العقود والمواقع دون اعتبارها سجل حضور" action={<button className="btn-primary" onClick={() => setOpen(true)}><Plus size={18} /> إضافة وردية</button>} />

      <div className="summary-grid">
        <SummaryCard label="مجدولة" value={planned} icon={CalendarDays} tone="neutral" />
        <SummaryCard label="مؤكدة" value={confirmed} icon={ShieldCheck} tone="info" />
        <SummaryCard label="مكتملة" value={completed} icon={CalendarCheck2} tone="positive" />
        <SummaryCard label="ملغاة" value={cancelled} icon={CircleX} tone={cancelled ? 'danger' : 'positive'} />
      </div>

      <section className="card mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2"><button type="button" className="btn-secondary px-3" onClick={() => setWeekOffset((value) => value - 1)}>{locale === 'ar' ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}</button><button type="button" className="btn-secondary" onClick={() => setWeekOffset(0)}>هذا الأسبوع</button><button type="button" className="btn-secondary px-3" onClick={() => setWeekOffset((value) => value + 1)}>{locale === 'ar' ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}</button></div>
          <div className="font-extrabold" style={{ color: 'var(--text-heading)' }}>{formatLocalizedDate(week.start)} — {formatLocalizedDate(new Date(week.end.getTime() - 1))}</div>
          <div className="flex items-center gap-2 text-xs muted"><AlertTriangle size={16} className="text-warning" /> يمنع النظام تداخل ورديتين للعامل نفسه.</div>
        </div>
        <div className="mt-4 semantic-legend" aria-label="مفتاح ألوان الجدولة">
          <span className="legend-item"><span className="legend-dot legend-neutral" />مجدولة</span>
          <span className="legend-item"><span className="legend-dot legend-info" />مؤكدة</span>
          <span className="legend-item"><span className="legend-dot legend-positive" />مكتملة</span>
          <span className="legend-item"><span className="legend-dot legend-danger" />ملغاة أو متعارضة</span>
        </div>
      </section>

      <section className="card overflow-x-auto p-0">
        <div className="grid min-w-[980px] grid-cols-[90px_repeat(7,1fr)] border-b" style={{ borderColor: 'var(--border)' }}>
          <div className="p-3 text-center text-xs muted">الوقت</div>
          {week.days.map((day) => <div key={day.toISOString()} className="border-s p-3 text-center" style={{ borderColor: 'var(--border)' }}><div className="text-xs muted">{day.toLocaleDateString(getCurrentIntlLocale(), { weekday: 'long' })}</div><div className="mt-1 font-extrabold" style={{ color: 'var(--text-heading)' }}>{day.toLocaleDateString(getCurrentIntlLocale(), { day: 'numeric' })}</div></div>)}
        </div>
        <div className="grid min-w-[980px] grid-cols-[90px_repeat(7,1fr)]">
          <div className="space-y-16 p-3 text-center text-xs muted">{['06:00', '12:00', '18:00', '00:00'].map((time) => <div key={time}>{time}</div>)}</div>
          {week.days.map((day) => {
            const daySchedules = schedules.filter((item: any) => new Date(item.startsAt).toDateString() === day.toDateString());
            return (
              <div key={day.toISOString()} className="schedule-cell border-s p-2" style={{ borderColor: 'var(--border)' }}>
                {isLoading ? <div className="h-20 animate-pulse rounded-lg bg-primary-500/5" /> : daySchedules.map((schedule: any) => (
                  <div key={schedule.id} className={`schedule-block mb-2 rounded-lg p-3 text-xs ${shiftClasses[schedule.status] ?? shiftClasses.PLANNED}`}>
                    <div className="font-extrabold">{schedule.shiftName}</div>
                    <div className="mt-1 font-semibold">{schedule.site.name}</div>
                    <div className="mt-1 opacity-80">{schedule.worker?.fullName ?? 'غير مخصص'}</div>
                    <div className="mt-2 flex items-center justify-between gap-2"><span>{new Date(schedule.startsAt).toLocaleTimeString(getCurrentIntlLocale(), { hour: '2-digit', minute: '2-digit' })} — {new Date(schedule.endsAt).toLocaleTimeString(getCurrentIntlLocale(), { hour: '2-digit', minute: '2-digit' })}</span>{schedule.isReplacement ? <StatusBadge status="PENDING" label="بديل" /> : null}</div>
                  </div>
                ))}
                {!isLoading && !daySchedules.length ? <div className="grid h-full min-h-40 place-items-center"><EmptyState compact title="لا ورديات" description="لا توجد ورديات مجدولة في هذا اليوم." /></div> : null}
              </div>
            );
          })}
        </div>
      </section>

      <Modal open={open} onClose={() => setOpen(false)} title="إضافة وردية خدمة" width="max-w-3xl">
        <form onSubmit={(event) => { event.preventDefault(); create.mutate(); }} className="grid gap-4 sm:grid-cols-2">
          <label className="field-block"><span className="field-label">العقد *</span><AppSelect required className="input" value={contractId} onChange={(event) => { setContractId(event.target.value); setForm({ ...form, siteId: '' }); }}><option value="">اختر العقد</option>{contracts.map((contract: any) => <option key={contract.id} value={contract.id}>{contract.number} - {contract.title}</option>)}</AppSelect></label>
          <label className="field-block"><span className="field-label">الموقع *</span><AppSelect required className="input" value={form.siteId} onChange={(event) => setForm({ ...form, siteId: event.target.value })}><option value="">اختر الموقع</option>{(selectedContract?.sites ?? []).map((entry: any) => <option key={entry.site.id} value={entry.site.id}>{entry.site.name}</option>)}</AppSelect></label>
          <label className="field-block"><span className="field-label">العامل</span><AppSelect className="input" value={form.workerId} onChange={(event) => setForm({ ...form, workerId: event.target.value })}><option value="">غير مخصص</option>{workers.map((worker: any) => <option key={worker.id} value={worker.id}>{worker.employeeNo} - {worker.fullName}</option>)}</AppSelect></label>
          <label className="field-block"><span className="field-label">اسم الوردية</span><input className="input" value={form.shiftName} onChange={(event) => setForm({ ...form, shiftName: event.target.value })} /></label>
          <div className="sm:col-span-2"><LocalizedDateTimeField label="بداية الوردية" value={form.startsAt} onChange={(startsAt) => setForm({ ...form, startsAt })} required /></div>
          <div className="sm:col-span-2"><LocalizedDateTimeField label="نهاية الوردية" value={form.endsAt} onChange={(endsAt) => setForm({ ...form, endsAt })} required /></div>
          <label className="toggle-row sm:col-span-2"><div><div className="toggle-label">حارس بديل</div><div className="toggle-description">فعّل عند تغطية غياب أو استبدال مؤقت.</div></div><input type="checkbox" checked={form.isReplacement} onChange={(event) => setForm({ ...form, isReplacement: event.target.checked })} /><span className="toggle-track"><span className="toggle-thumb" /></span></label>
          <label className="field-block sm:col-span-2"><span className="field-label">ملاحظات</span><textarea className="input" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label>
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>إلغاء</button><button className="btn-primary" disabled={create.isPending}>حفظ الوردية</button></div>
        </form>
      </Modal>
    </>
  );
}
