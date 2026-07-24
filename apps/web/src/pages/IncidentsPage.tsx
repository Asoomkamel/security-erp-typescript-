import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertOctagon, Clock3, MessageSquareWarning, Plus, UserRound } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { AppSelect } from '../components/ui/FormControls';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { getCurrentIntlLocale } from '../utils/locale';

const columns = [
  { status: 'NEW', title: 'جديدة', tone: 'bg-primary-500/10 text-primary-500' },
  { status: 'IN_REVIEW', title: 'قيد المراجعة', tone: 'bg-warning/10 text-warning' },
  { status: 'RESOLVED', title: 'تم الحل', tone: 'bg-success/10 text-success' },
];

const priorityTone: Record<string, string> = {
  LOW: 'NEW', MEDIUM: 'PENDING', HIGH: 'REJECTED', CRITICAL: 'OVERDUE',
};

export function IncidentsPage() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [dragId, setDragId] = useState<string>();
  const [form, setForm] = useState({ title: '', description: '', priority: 'MEDIUM', clientId: '', siteId: '', workerId: '' });
  const { data: incidents = [], isLoading } = useQuery({ queryKey: ['incidents'], queryFn: () => api.get('/incidents').then((response) => response.data) });
  const { data: clients } = useQuery({ queryKey: ['clients-options'], queryFn: () => api.get('/clients', { params: { pageSize: 100 } }).then((response) => response.data.data) });
  const { data: workers = [] } = useQuery({ queryKey: ['workers-options'], queryFn: () => api.get('/workers').then((response) => response.data) });
  const create = useMutation({
    mutationFn: () => api.post('/incidents', { ...form, clientId: form.clientId || undefined, siteId: form.siteId || undefined, workerId: form.workerId || undefined }),
    onSuccess: () => { toast.success('تم إنشاء البلاغ.'); setOpen(false); void queryClient.invalidateQueries({ queryKey: ['incidents'] }); },
    onError: (error: any) => toast.error(error.response?.data?.message ?? 'تعذر إنشاء البلاغ.'),
  });
  const move = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api.patch(`/incidents/${id}/status`, { status }),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: ['incidents'] });
      const previous = queryClient.getQueryData<any[]>(['incidents']);
      queryClient.setQueryData<any[]>(['incidents'], (old = []) => old.map((item: Record<string, any>) => item.id === id ? { ...item, status } : item));
      return { previous };
    },
    onError: (_error, _variables, context) => { if (context?.previous) queryClient.setQueryData(['incidents'], context.previous); toast.error('تعذر تحديث الحالة.'); },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['incidents'] }),
  });

  return (
    <>
      <PageHeader title="البلاغات والشكاوى" subtitle="متابعة الملاحظات التشغيلية وطلبات الاستبدال عبر لوحة Kanban" action={<button className="btn-primary" onClick={() => setOpen(true)}><Plus size={18} /> بلاغ جديد</button>} />
      {isLoading ? <div className="grid gap-5 lg:grid-cols-3">{columns.map((column) => <div key={column.status} className="card h-96 animate-pulse" />)}</div> : (
        <div className="grid gap-5 xl:grid-cols-3">
          {columns.map((column) => {
            const items = incidents.filter((incident: any) => incident.status === column.status);
            return (
              <section
                key={column.status}
                className="rounded-card border p-4"
                style={{ borderColor: 'var(--border)', background: 'color-mix(in srgb, var(--card-bg) 88%, transparent)' }}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => { if (dragId) move.mutate({ id: dragId, status: column.status }); setDragId(undefined); }}
              >
                <header className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2"><span className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${column.tone}`}>{column.title}</span><span className="badge bg-slate-500/10 text-slate-500">{items.length}</span></div>
                  <MessageSquareWarning size={18} className="muted" />
                </header>
                <div className="space-y-3">
                  {items.map((incident: any) => (
                    <article
                      key={incident.id}
                      draggable
                      onDragStart={() => setDragId(incident.id)}
                      className="card cursor-grab p-4 active:cursor-grabbing"
                    >
                      <div className="mb-3 flex items-start justify-between gap-2"><StatusBadge status={priorityTone[incident.priority] ?? 'PENDING'} label={incident.priority} /><span className="text-xs muted">{incident.number}</span></div>
                      <h3 className="font-semibold" style={{ color: 'var(--text-heading)' }}>{incident.title}</h3>
                      <p className="mt-2 line-clamp-3 text-xs leading-5 muted">{incident.description}</p>
                      <div className="mt-4 border-t pt-3 text-xs" style={{ borderColor: 'var(--border)' }}>
                        <div className="flex items-center gap-2"><AlertOctagon size={14} className="text-warning" />{incident.client?.name ?? 'عام'} {incident.site?.name ? `• ${incident.site.name}` : ''}</div>
                        <div className="mt-2 flex items-center justify-between"><span className="flex items-center gap-1 muted"><Clock3 size={13} />{new Date(incident.createdAt).toLocaleDateString(getCurrentIntlLocale())}</span><span className="flex items-center gap-1 muted"><UserRound size={13} />{incident.assignedTo?.fullName ?? 'غير مسند'}</span></div>
                      </div>
                    </article>
                  ))}
                  {!items.length ? <div className="grid h-28 place-items-center rounded-lg border border-dashed muted" style={{ borderColor: 'var(--border)' }}>اسحب بطاقة إلى هنا</div> : null}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="إنشاء بلاغ أو شكوى">
        <form onSubmit={(event) => { event.preventDefault(); create.mutate(); }} className="grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className="mb-2 block text-sm font-medium">عنوان البلاغ *</span><input required className="input" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
          <label><span className="mb-2 block text-sm font-medium">الأولوية</span><AppSelect className="input" value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}><option value="LOW">منخفضة</option><option value="MEDIUM">متوسطة</option><option value="HIGH">عالية</option><option value="CRITICAL">حرجة</option></AppSelect></label>
          <label><span className="mb-2 block text-sm font-medium">العميل</span><AppSelect className="input" value={form.clientId} onChange={(event) => setForm({ ...form, clientId: event.target.value })}><option value="">عام</option>{(clients ?? []).map((client: any) => <option key={client.id} value={client.id}>{client.name}</option>)}</AppSelect></label>
          <label><span className="mb-2 block text-sm font-medium">العامل المرتبط</span><AppSelect className="input" value={form.workerId} onChange={(event) => setForm({ ...form, workerId: event.target.value })}><option value="">غير محدد</option>{workers.map((worker: any) => <option key={worker.id} value={worker.id}>{worker.fullName}</option>)}</AppSelect></label>
          <label className="sm:col-span-2"><span className="mb-2 block text-sm font-medium">التفاصيل *</span><textarea required className="input min-h-32" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>إلغاء</button><button className="btn-primary" disabled={create.isPending}>حفظ البلاغ</button></div>
        </form>
      </Modal>
    </>
  );
}
