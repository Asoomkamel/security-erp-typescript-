import { zodResolver } from '@hookform/resolvers/zod';
import { LoginSchema, type LoginInput } from '@security-erp/shared';
import { LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '../api/client';
import { useAuthStore } from '../stores/auth-store';
import { useUiStore } from '../stores/ui-store';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setUser = useAuthStore((state) => state.setUser);
  const hydratePreferences = useUiStore((state) => state.hydrate);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginInput>({
    resolver: zodResolver(LoginSchema),
    defaultValues: { email: 'admin@security-erp.local', password: 'password' },
  });

  const submit = handleSubmit(async (values) => {
    try {
      const response = await api.post('/auth/login', values);
      setUser(response.data.user);
      const preferences = await api
        .get('/settings/preferences')
        .then((settingsResponse) => settingsResponse.data)
        .catch(() => null);
      if (preferences) hydratePreferences(preferences);
      const target = (location.state as { from?: string } | null)?.from ?? '/';
      navigate(target, { replace: true });
    } catch (error: any) {
      toast.error(error.response?.data?.message ?? 'تعذر تسجيل الدخول.');
    }
  });

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_0.9fr]">
      <section className="relative hidden overflow-hidden bg-[#161d31] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, #7367f0 0, transparent 28%), radial-gradient(circle at 80% 70%, #00cfe8 0, transparent 24%)' }} />
        <div className="relative flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary-500"><ShieldCheck size={28} /></div>
          <div><div className="text-xl font-bold">درع الأمن</div><div className="text-sm text-white/60">Security ERP Platform</div></div>
        </div>
        <div className="relative max-w-xl">
          <h1 className="text-4xl font-bold leading-tight">إدارة العقود والخدمات الأمنية في منصة واحدة.</h1>
          <p className="mt-5 text-lg leading-8 text-white/70">عروض الأسعار، العقود، العمالة الداخلية والخارجية، إثباتات الخدمة، التسويات، الفواتير والمستندات الرسمية.</p>
        </div>
        <div className="relative text-sm text-white/50">TypeScript • React • NestJS • PostgreSQL</div>
      </section>
      <section className="flex items-center justify-center bg-[var(--app-bg)] p-6">
        <form onSubmit={submit} className="card w-full max-w-md p-8">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-primary-500/10 text-primary-500"><ShieldCheck size={30} /></div>
            <h2 className="text-2xl font-bold" style={{ color: 'var(--text-heading)' }}>تسجيل الدخول</h2>
            <p className="mt-2 muted">أدخل بيانات حسابك للمتابعة</p>
          </div>
          <label className="mb-5 block">
            <span className="mb-2 block text-sm font-medium">البريد الإلكتروني</span>
            <div className="relative">
              <Mail className="absolute top-1/2 -translate-y-1/2 muted rtl:right-3 ltr:left-3" size={18} />
              <input className="input rtl:pr-10 ltr:pl-10" {...register('email')} />
            </div>
            {errors.email ? <span className="mt-1 block text-xs text-danger">{errors.email.message}</span> : null}
          </label>
          <label className="mb-6 block">
            <span className="mb-2 block text-sm font-medium">كلمة المرور</span>
            <div className="relative">
              <LockKeyhole className="absolute top-1/2 -translate-y-1/2 muted rtl:right-3 ltr:left-3" size={18} />
              <input type="password" className="input rtl:pr-10 ltr:pl-10" {...register('password')} />
            </div>
            {errors.password ? <span className="mt-1 block text-xs text-danger">{errors.password.message}</span> : null}
          </label>
          <button className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'جارٍ الدخول...' : 'تسجيل الدخول'}</button>
          <div className="mt-6 rounded-lg bg-primary-500/10 p-3 text-center text-xs muted">الحساب التجريبي: admin@security-erp.local / password</div>
        </form>
      </section>
    </div>
  );
}
