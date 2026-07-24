import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useAuthStore } from '../stores/auth-store';

export function BranchesPage() {
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: '', name: '' });
  const { data: branches = [], isLoading } = useQuery({ queryKey: ['branches'], queryFn: () => api.get('/branches').then((response) => response.data) });
  const create = useMutation({
    mutationFn: () => api.post('/branches', form),
    onSuccess: () => { toast.success('تم إنشاء الفرع.'); setOpen(false); setForm({ code: '', name: '' }); void queryClient.invalidateQueries({ queryKey: ['branches'] }); },
    onError: (error: any) => toast.error(error.response?.data?.message ?? 'تعذر إنشاء الفرع.'),
  });

  const columns: DataTableColumn<any>[] = [
    { key: 'branch', header: 'الفرع', cell: (branch) => <div className="flex items-center gap-3"><div className="summary-icon summary-neutral"><Building size={20} /></div><div><div className="font-extrabold" style={{ color: 'var(--text-heading)' }}>{branch.name}</div><div className="text-xs muted">{branch.code}</div></div></div> },
    { key: 'users', header: 'المستخدمون', cell: (branch) => branch._count.users },
    { key: 'clients', header: 'العملاء', cell: (branch) => branch._count.clients },
    { key: 'workers', header: 'العاملون', cell: (branch) => branch._count.workers },
    { key: 'contracts', header: 'العقود', cell: (branch) => branch._count.contracts },
    { key: 'status', header: 'الحالة', cell: (branch) => <StatusBadge status={branch.isActive ? 'ACTIVE' : 'INACTIVE'} label={branch.isActive ? 'نشط' : 'متوقف'} /> },
  ];

  return (
    <>
      <PageHeader title="الفروع" subtitle="إدارة الفروع وعزل بيانات التشغيل والعملاء والعقود" action={user?.role === 'SUPER_ADMIN' ? <button className="btn-primary" onClick={() => setOpen(true)}><Plus size={18} /> فرع جديد</button> : undefined} />
      <DataTable rows={branches} columns={columns} rowKey={(branch) => branch.id} isLoading={isLoading} pageSize={8} minWidth={760} emptyTitle="لا توجد فروع" emptyDescription="أضف الفرع الرئيسي أو الفروع التشغيلية لبدء توزيع البيانات والصلاحيات." emptyAction={user?.role === 'SUPER_ADMIN' ? <button type="button" className="btn-primary" onClick={() => setOpen(true)}><Plus size={17} /> إضافة فرع</button> : undefined} recordLabel="فرع" />
      <Modal open={open} onClose={() => setOpen(false)} title="إضافة فرع">
        <form onSubmit={(event) => { event.preventDefault(); create.mutate(); }} className="space-y-4">
          <label className="field-block"><span className="field-label">رمز الفرع *</span><input className="input" required maxLength={20} value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} placeholder="JED" /></label>
          <label className="field-block"><span className="field-label">اسم الفرع *</span><input className="input" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>إلغاء</button><button className="btn-primary" disabled={create.isPending}>حفظ</button></div>
        </form>
      </Modal>
    </>
  );
}
