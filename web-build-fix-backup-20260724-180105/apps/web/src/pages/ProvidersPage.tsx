import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Plus, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';

export function ProvidersPage() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', legalName: '', taxNumber: '', licenseNo: '', licenseExpiry: '', email: '', phone: '', bankName: '', iban: '' });
  const { data: providers = [], isLoading } = useQuery({ queryKey: ['providers'], queryFn: () => api.get('/providers').then((response) => response.data) });
  const create = useMutation({
    mutationFn: () => api.post('/providers', { ...form, licenseExpiry: form.licenseExpiry || undefined, email: form.email || undefined }),
    onSuccess: () => { toast.success('تم إنشاء شركة التوريد.'); setOpen(false); void queryClient.invalidateQueries({ queryKey: ['providers'] }); },
    onError: (error: any) => toast.error(error.response?.data?.message ?? 'تعذر حفظ المورد.'),
  });

  return (
    <>
      <PageHeader title="شركات توريد الحراس" subtitle="الموردون المتخصصون والرخص والحراس والفواتير والتسويات" action={<button className="btn-primary" onClick={() => setOpen(true)}><Plus size={18} /> شركة جديدة</button>} />
      <section className="table-shell">
        <table className="data-table">
          <thead><tr><th>الشركة</th><th>الرخصة</th><th>التواصل</th><th>الحراس</th><th>التسويات</th><th>الحساب البنكي</th><th>الحالة</th></tr></thead>
          <tbody>
            {isLoading ? <tr><td colSpan={7} className="py-12 text-center muted">جارٍ التحميل...</td></tr> : null}
            {providers.map((provider: any) => (
              <tr key={provider.id}>
                <td><div className="flex items-center gap-3"><div className="rounded-xl bg-primary-500/10 p-3 text-primary-500"><Building2 size={20} /></div><div><div className="font-semibold" style={{ color: 'var(--text-heading)' }}>{provider.name}</div><div className="text-xs muted">{provider.legalName ?? provider.taxNumber ?? '-'}</div></div></div></td>
                <td><div className="flex items-center gap-1"><ShieldCheck size={15} />{provider.licenseNo ?? '-'}</div><div className="text-xs muted">{provider.licenseExpiry ? new Date(provider.licenseExpiry).toLocaleDateString('ar-SA') : '-'}</div></td>
                <td>{provider.phone ?? '-'}<div className="text-xs muted">{provider.email ?? '-'}</div></td>
                <td>{provider._count.workers}</td>
                <td>{provider._count.settlements}</td>
                <td>{provider.bankName ?? '-'}<div className="text-xs muted">{provider.iban ?? '-'}</div></td>
                <td><StatusBadge status={provider.isActive ? 'ACTIVE' : 'CANCELLED'} label={provider.isActive ? 'نشط' : 'غير نشط'} /></td>
              </tr>
            ))}
            {!isLoading && !providers.length ? <tr><td colSpan={7} className="py-12 text-center muted">لا توجد شركات توريد.</td></tr> : null}
          </tbody>
        </table>
      </section>
      <Modal open={open} onClose={() => setOpen(false)} title="إضافة شركة توريد">
        <form onSubmit={(event) => { event.preventDefault(); create.mutate(); }} className="grid gap-4 sm:grid-cols-2">
          {[
            ['name', 'اسم الشركة *'], ['legalName', 'الاسم القانوني'], ['taxNumber', 'الرقم الضريبي'], ['licenseNo', 'رقم الترخيص'], ['email', 'البريد الإلكتروني'], ['phone', 'الهاتف'], ['bankName', 'اسم البنك'], ['iban', 'IBAN'],
          ].map(([key, label]) => <label key={key}><span className="mb-2 block text-sm font-medium">{label}</span><input required={key === 'name'} className="input" value={(form as any)[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} /></label>)}
          <label><span className="mb-2 block text-sm font-medium">انتهاء الترخيص</span><input type="date" className="input" value={form.licenseExpiry} onChange={(event) => setForm({ ...form, licenseExpiry: event.target.value })} /></label>
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>إلغاء</button><button className="btn-primary" disabled={create.isPending}>حفظ الشركة</button></div>
        </form>
      </Modal>
    </>
  );
}
