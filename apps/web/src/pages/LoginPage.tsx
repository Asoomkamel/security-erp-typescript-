import { zodResolver } from '@hookform/resolvers/zod';
import { LoginSchema, type LoginInput } from '@security-erp/shared';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  FileCheck2,
  KeyRound,
  Languages,
  LockKeyhole,
  Mail,
  MapPin,
  RadioTower,
  Route,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuthStore } from '../stores/auth-store';
import { useUiStore } from '../stores/ui-store';
import './login.css';

const loginCopy = {
  ar: {
    brand: 'درع الأمن',
    brandSubtitle: 'نظام إدارة شركات الحراسة',
    heroEyebrow: 'منصة تشغيل شركات الحراسة',
    heroTitle: 'إدارة العقود والخدمات الأمنية في منصة واحدة.',
    heroDescription:
      'عروض الأسعار، العقود، العمالة الداخلية والخارجية، إثباتات الخدمة، التسويات، الفواتير والمستندات الرسمية.',
    networkTitle: 'منظومة تشغيل مترابطة',
    sites: 'مواقع الحراسة',
    operations: 'مركز العمليات',
    contracts: 'العقود والتوثيق',
    featureSites: 'ربط نقاط الخدمة بالعقود والجداول',
    featureCoverage: 'متابعة التغطية وإثباتات التنفيذ',
    featureDocuments: 'إدارة المستندات الرسمية والتحصيل',
    signIn: 'تسجيل الدخول',
    signInDescription: 'أدخل بيانات حسابك المؤسسي للوصول إلى لوحة التحكم',
    email: 'البريد الإلكتروني',
    emailPlaceholder: 'name@company.com',
    password: 'كلمة المرور',
    passwordPlaceholder: 'أدخل كلمة المرور',
    rememberMe: 'تذكرني على هذا الجهاز',
    forgotPassword: 'نسيت كلمة المرور؟',
    signingIn: 'جارٍ تسجيل الدخول...',
    submit: 'تسجيل الدخول',
    secureSession: 'تُحمى الجلسة وتُدار وفق صلاحيات حسابك وفرعك.',
    switchLanguage: 'English',
    switchLanguageLabel: 'Switch to English',
    showPassword: 'إظهار كلمة المرور',
    hidePassword: 'إخفاء كلمة المرور',
    invalidEmail: 'أدخل بريدًا إلكترونيًا صحيحًا.',
    invalidPassword: 'يجب ألا تقل كلمة المرور عن 8 أحرف.',
    loginFailed: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    tooManyAttempts: 'تم تجاوز عدد المحاولات المسموح. انتظر قليلًا ثم حاول مرة أخرى.',
    serviceUnavailable: 'تعذر الاتصال بخدمة تسجيل الدخول. تحقق من تشغيل الخادم ثم حاول مجددًا.',
    unexpectedError: 'تعذر إكمال تسجيل الدخول الآن. حاول مرة أخرى.',
    recoveryTitle: 'استعادة الوصول إلى الحساب',
    recoveryDescription:
      'لأسباب أمنية، تتم إعادة تعيين كلمة المرور بواسطة مسؤول النظام أو مدير الفرع. تواصل مع المسؤول واذكر بريدك الوظيفي فقط.',
    recoveryWarning:
      'لن يطلب منك النظام أو مسؤول الدعم مشاركة كلمة المرور الحالية.',
    understood: 'فهمت',
    close: 'إغلاق',
  },
  en: {
    brand: 'Security Shield',
    brandSubtitle: 'Security Company Management',
    heroEyebrow: 'Security operations platform',
    heroTitle: 'Manage security contracts and services in one platform.',
    heroDescription:
      'Quotations, contracts, internal and external workforce, service confirmations, settlements, invoices, and official documents.',
    networkTitle: 'Connected operations',
    sites: 'Guard sites',
    operations: 'Operations centre',
    contracts: 'Contracts & records',
    featureSites: 'Connect service points to contracts and schedules',
    featureCoverage: 'Track coverage and service confirmations',
    featureDocuments: 'Manage official documents and collections',
    signIn: 'Sign in',
    signInDescription: 'Enter your organisation account to open the dashboard',
    email: 'Email address',
    emailPlaceholder: 'name@company.com',
    password: 'Password',
    passwordPlaceholder: 'Enter your password',
    rememberMe: 'Remember me on this device',
    forgotPassword: 'Forgot password?',
    signingIn: 'Signing in...',
    submit: 'Sign in',
    secureSession: 'Your session is protected and limited by account and branch permissions.',
    switchLanguage: 'العربية',
    switchLanguageLabel: 'التبديل إلى العربية',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    invalidEmail: 'Enter a valid email address.',
    invalidPassword: 'Password must contain at least 8 characters.',
    loginFailed: 'The email address or password is incorrect.',
    tooManyAttempts: 'Too many sign-in attempts. Wait a moment, then try again.',
    serviceUnavailable: 'The sign-in service could not be reached. Check the server and try again.',
    unexpectedError: 'Sign-in could not be completed. Try again.',
    recoveryTitle: 'Recover account access',
    recoveryDescription:
      'For security, password resets are completed by a system administrator or branch manager. Contact them and provide only your work email address.',
    recoveryWarning:
      'The system and support staff will never ask you to share your current password.',
    understood: 'Understood',
    close: 'Close',
  },
} as const;

type LoginErrorKind =
  | 'invalidCredentials'
  | 'tooManyAttempts'
  | 'serviceUnavailable'
  | 'unexpectedError';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setUser = useAuthStore((state) => state.setUser);
  const setCsrfToken = useAuthStore((state) => state.setCsrfToken);
  const hydratePreferences = useUiStore((state) => state.hydrate);
  const locale = useUiStore((state) => state.locale);
  const setPreference = useUiStore((state) => state.setPreference);
  const [showPassword, setShowPassword] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [loginError, setLoginError] = useState<LoginErrorKind | null>(null);
  const copy = loginCopy[locale];

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(LoginSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
  });

  useEffect(() => {
    if (!recoveryOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setRecoveryOpen(false);
    };

    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [recoveryOpen]);

  const submit = handleSubmit(async (values) => {
    setLoginError(null);

    try {
      const response = await api.post('/auth/login', values);
      setUser(response.data.user);
      setCsrfToken(response.data.csrfToken ?? null);
      const preferences = await api
        .get('/settings/preferences')
        .then((settingsResponse) => settingsResponse.data)
        .catch(() => null);
      if (preferences) hydratePreferences(preferences);
      const target = (location.state as { from?: string } | null)?.from ?? '/';
      navigate(target, { replace: true });
    } catch (error: any) {
      const status = Number(error?.response?.status ?? 0);

      if (status === 401) {
        setLoginError('invalidCredentials');
      } else if (status === 429) {
        setLoginError('tooManyAttempts');
      } else if (!error?.response) {
        setLoginError('serviceUnavailable');
      } else {
        setLoginError('unexpectedError');
      }
    }
  });

  const loginErrorMessage = loginError
    ? {
        invalidCredentials: copy.loginFailed,
        tooManyAttempts: copy.tooManyAttempts,
        serviceUnavailable: copy.serviceUnavailable,
        unexpectedError: copy.unexpectedError,
      }[loginError]
    : null;

  const toggleLanguage = () => {
    setPreference('locale', locale === 'ar' ? 'en' : 'ar');
  };

  return (
    <main className="login-page">
      <section className="login-identity-panel" aria-labelledby="login-hero-title">
        <div className="login-sector-grid" aria-hidden="true" />
        <div className="login-orbit login-orbit-one" aria-hidden="true" />
        <div className="login-orbit login-orbit-two" aria-hidden="true" />

        <div className="login-identity-content">
          <div className="login-hero-copy">
            <div className="login-eyebrow">
              <RadioTower size={17} aria-hidden="true" />
              <span>{copy.heroEyebrow}</span>
            </div>

            <h1 id="login-hero-title">{copy.heroTitle}</h1>
            <p>{copy.heroDescription}</p>
          </div>

          <div className="login-guard-network" aria-label={copy.networkTitle}>
            <svg
              className="login-network-lines"
              viewBox="0 0 680 300"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M92 218 C180 118 252 126 336 150 S492 194 588 82" />
              <path d="M92 218 C214 258 360 258 552 228" />
              <path d="M336 150 C396 76 482 62 588 82" />
              <circle cx="92" cy="218" r="7" />
              <circle cx="336" cy="150" r="8" />
              <circle cx="588" cy="82" r="7" />
              <circle cx="552" cy="228" r="7" />
            </svg>

            <div className="login-network-node login-node-sites">
              <MapPin size={19} aria-hidden="true" />
              <span>{copy.sites}</span>
            </div>
            <div className="login-network-node login-node-operations">
              <RadioTower size={19} aria-hidden="true" />
              <span>{copy.operations}</span>
            </div>
            <div className="login-network-node login-node-contracts">
              <FileCheck2 size={19} aria-hidden="true" />
              <span>{copy.contracts}</span>
            </div>
            <div className="login-network-node login-node-route" aria-hidden="true">
              <Route size={19} />
            </div>
          </div>

          <div className="login-feature-list" aria-label={copy.networkTitle}>
            <div>
              <MapPin size={18} aria-hidden="true" />
              <span>{copy.featureSites}</span>
            </div>
            <div>
              <Route size={18} aria-hidden="true" />
              <span>{copy.featureCoverage}</span>
            </div>
            <div>
              <FileCheck2 size={18} aria-hidden="true" />
              <span>{copy.featureDocuments}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="login-form-panel">
        <div className="login-form-shell">
          <header className="login-brand-row">
            <div className="login-brand-lockup">
              <div className="login-brand-mark" aria-hidden="true">
                <ShieldCheck size={27} />
              </div>
              <div>
                <div className="login-brand-name">{copy.brand}</div>
                <div className="login-brand-subtitle">{copy.brandSubtitle}</div>
              </div>
            </div>

            <button
              type="button"
              className="login-language-switch"
              onClick={toggleLanguage}
              aria-label={copy.switchLanguageLabel}
              title={copy.switchLanguageLabel}
            >
              <Languages size={18} aria-hidden="true" />
              <span>{locale === 'ar' ? 'English' : 'العربية'}</span>
            </button>
          </header>

          <form onSubmit={submit} className="login-card" noValidate>
            <div className="login-card-heading">
              <h2>{copy.signIn}</h2>
              <p>{copy.signInDescription}</p>
            </div>

            {loginErrorMessage ? (
              <div
                className="login-auth-error"
                role="alert"
                aria-live="assertive"
              >
                <AlertCircle size={18} aria-hidden="true" />
                <span>{loginErrorMessage}</span>
              </div>
            ) : null}

            <label className="login-field">
              <span>{copy.email}</span>
              <div className="login-input-wrap">
                <Mail className="login-field-icon" size={19} aria-hidden="true" />
                <input
                  className="input login-input"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  placeholder={copy.emailPlaceholder}
                  aria-invalid={Boolean(errors.email)}
                  onInput={() => setLoginError(null)}
                  {...register('email')}
                />
              </div>
              {errors.email ? (
                <span className="login-field-error" role="alert">
                  {copy.invalidEmail}
                </span>
              ) : null}
            </label>

            <label className="login-field">
              <span>{copy.password}</span>
              <div className="login-input-wrap">
                <LockKeyhole className="login-field-icon" size={19} aria-hidden="true" />
                <input
                  className="input login-input login-password-input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder={copy.passwordPlaceholder}
                  aria-invalid={Boolean(errors.password)}
                  onInput={() => setLoginError(null)}
                  {...register('password')}
                />
                <button
                  type="button"
                  className="login-password-toggle"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? copy.hidePassword : copy.showPassword}
                  title={showPassword ? copy.hidePassword : copy.showPassword}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              {errors.password ? (
                <span className="login-field-error" role="alert">
                  {copy.invalidPassword}
                </span>
              ) : null}
            </label>

            <div className="login-form-options">
              <label className="login-remember">
                <input type="checkbox" {...register('rememberMe')} />
                <span>{copy.rememberMe}</span>
              </label>

              <button
                type="button"
                className="login-forgot-link"
                onClick={() => setRecoveryOpen(true)}
              >
                {copy.forgotPassword}
              </button>
            </div>

            <button type="submit" className="btn-primary login-submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <span className="login-submit-spinner" aria-hidden="true" />
                  {copy.signingIn}
                </>
              ) : (
                <>
                  <LockKeyhole size={18} aria-hidden="true" />
                  {copy.submit}
                </>
              )}
            </button>

            <div className="login-security-note">
              <CheckCircle2 size={17} aria-hidden="true" />
              <span>{copy.secureSession}</span>
            </div>
          </form>
        </div>
      </section>

      {recoveryOpen ? (
        <div
          className="login-dialog-backdrop"
          role="presentation"
          onMouseDown={() => setRecoveryOpen(false)}
        >
          <section
            className="login-recovery-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="recovery-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="login-dialog-close"
              onClick={() => setRecoveryOpen(false)}
              aria-label={copy.close}
              title={copy.close}
            >
              <X size={20} />
            </button>

            <div className="login-recovery-icon" aria-hidden="true">
              <KeyRound size={26} />
            </div>
            <h2 id="recovery-title">{copy.recoveryTitle}</h2>
            <p>{copy.recoveryDescription}</p>
            <div className="login-recovery-warning">
              <LockKeyhole size={17} aria-hidden="true" />
              <span>{copy.recoveryWarning}</span>
            </div>
            <button
              type="button"
              className="btn-primary"
              onClick={() => setRecoveryOpen(false)}
            >
              {copy.understood}
            </button>
          </section>
        </div>
      ) : null}
    </main>
  );
}
