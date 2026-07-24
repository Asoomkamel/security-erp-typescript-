import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock3, LogIn, Plus, ShieldCheck, UserCog, UserRoundX } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { AppSelect } from '../components/ui/FormControls';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SummaryCard } from '../components/ui/SummaryCard';
import { useAuthStore } from '../stores/auth-store';
import { formatLocalizedDateTime } from '../utils/locale';

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: 'مدير النظام الأعلى', ADMIN: 'مدير نظام', MANAGER: 'مدير', HR: 'الموارد البشرية',
  ACCOUNTANT: 'محاسب', OPERATIONS: 'التشغيل', VIEWER: 'مشاهدة فقط',
};

export function UsersPage() {
  const currentUser = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'VIEWER', branchId: currentUser?.branchId ?? '' });
  const { data: users = [], isLoading } = useQuery({ queryKey: ['users'], queryFn: () => api.get('/users').then((response) => response.data) });
  const { data: branches = [] } = useQuery({ queryKey: ['branches'], queryFn: () => api.get('/branches').then((response) => response.data) });
  const create = useMutation({
    mutationFn: () => api.post('/users', { ...form, branchId: form.branchId || undefined }),
    onSuccess: () => {
      toast.success('تم إنشاء المستخدم.');
      setOpen(false);
      setForm({ fullName: '', email: '', password: '', role: 'VIEWER', branchId: currentUser?.branchId ?? '' });
      void queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (error: any) => toast.error(error.response?.data?.message ?? 'تعذر إنشاء المستخدم.'),
  });

  const summary = useMemo(() => ({
    total: users.length,
    active: users.filter((user: any) => user.isActive).length,
    inactive: users.filter((user: any) => !user.isActive).length,
    neverLoggedIn: users.filter((user: any) => !user.lastLoginAt).length,
  }), [users]);

  const columns: DataTableColumn<any>[] = [
    {
      key: 'user', header: 'المستخدم', cell: (user) => (
        <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-full bg-primary-500/10 text-primary-500"><UserCog size={19} /></div><div><div className="font-extrabold" style={{ color: 'var(--text-heading)' }}>{user.fullName}</div><div className="text-xs muted">{user.email}</div></div></div>
      ),
    },
    { key: 'role', header: 'الدور', cell: (user) => <span className="badge badge-neutral">{roleLabels[user.role] ?? user.role}</span> },
    { key: 'branch', header: 'الفرع', cell: (user) => user.branch?.name ?? '-' },
    {
      key: 'login', header: 'آخر دخول', cell: (user) => user.lastLoginAt ? (
        <span className="login-state login-state-success"><LogIn size={16} /><span>{formatLocalizedDateTime(user.lastLoginAt)}</span></span>
      ) : (
        <span className="login-state login-state-never"><Clock3 size={16} /><span>لم يسجل الدخول</span></span>
      ),
    },
    { key: 'status', header: 'الحالة', cell: (user) => <StatusBadge status={user.isActive ? 'ACTIVE' : 'INACTIVE'} label={user.isActive ? 'نشط' : 'معطل'} /> },
  ];

  return (
    <>
      <PageHeader title="المستخدمون والصلاحيات" subtitle="حسابات الإدارة والأدوار وربط المستخدمين بالفروع" action={<button className="btn-primary" onClick={() => setOpen(true)}><Plus size={18} /> مستخدم جديد</button>} />

      <div className="summary-grid">
        <SummaryCard label="إجمالي المستخدمين" value={summary.total} icon={UserCog} tone="neutral" />
        <SummaryCard label="حسابات نشطة" value={summary.active} icon={ShieldCheck} tone="positive" />
        <SummaryCard label="حسابات معطلة" value={summary.inactive} icon={UserRoundX} tone={summary.inactive ? 'danger' : 'positive'} />
        <SummaryCard label="لم يسجلوا الدخول" value={summary.neverLoggedIn} icon={Clock3} tone={summary.neverLoggedIn ? 'warning' : 'positive'} />
      </div>

      <DataTable
        rows={users}
        columns={columns}
        rowKey={(user) => user.id}
        isLoading={isLoading}
        pageSize={8}
        minWidth={820}
        emptyTitle="لا توجد حسابات مستخدمين"
        emptyDescription="أنشئ حسابات الإدارة وحدد الدور والفرع لكل مستخدم."
        emptyAction={<button type="button" className="btn-primary" onClick={() => setOpen(true)}><Plus size={17} /> إضافة مستخدم</button>}
        recordLabel="مستخدم"
      />

      <Modal open={open} onClose={() => setOpen(false)} title="إضافة مستخدم">
        <form onSubmit={(event) => { event.preventDefault(); create.mutate(); }} className="grid gap-4 sm:grid-cols-2">
          <label className="field-block"><span className="field-label">الاسم *</span><input className="input" required value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} /></label>
          <label className="field-block"><span className="field-label">البريد الإلكتروني *</span><input type="email" className="input" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
          <label className="field-block"><span className="field-label">كلمة المرور *</span><input type="password" className="input" required minLength={8} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>
          <label className="field-block"><span className="field-label">الدور *</span><AppSelect className="input" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>{Object.entries(roleLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</AppSelect></label>
          <label className="field-block sm:col-span-2"><span className="field-label">الفرع</span><AppSelect className="input" value={form.branchId} onChange={(event) => setForm({ ...form, branchId: event.target.value })}><option value="">بدون فرع محدد</option>{branches.map((branch: any) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</AppSelect></label>
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>إلغاء</button><button className="btn-primary" disabled={create.isPending}>حفظ المستخدم</button></div>
        </form>
      </Modal>
    </>
  );
}
