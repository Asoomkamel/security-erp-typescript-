import {
  Bell,
  Languages,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import { useResolvedTheme } from '../../hooks/useResolvedTheme';
import { localizedEnumLabel } from '../../i18n/legacy-translations';
import { useAuthStore } from '../../stores/auth-store';
import { useUiStore } from '../../stores/ui-store';

const searchableModules = [
  { to: '/', key: 'dashboard' }, { to: '/clients', key: 'clients' },
  { to: '/workers', key: 'workers' }, { to: '/evaluations', key: 'evaluations' },
  { to: '/quotations', key: 'quotations' }, { to: '/contracts', key: 'contracts' },
  { to: '/amendments', key: 'amendments' }, { to: '/schedules', key: 'schedules' },
  { to: '/attendance', key: 'attendance' }, { to: '/confirmations', key: 'confirmations' },
  { to: '/invoices', key: 'invoices' }, { to: '/settlements', key: 'settlements' },
  { to: '/providers', key: 'providers' }, { to: '/incidents', key: 'incidents' },
  { to: '/reports', key: 'reports' }, { to: '/settings', key: 'settings' },
  { to: '/branches', key: 'branches', adminOnly: true },
  { to: '/users', key: 'users', adminOnly: true },
] as const;

export function Topbar() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const setCsrfToken = useAuthStore((state) => state.setCsrfToken);
  const locale = useUiStore((state) => state.locale);
  const setPreference = useUiStore((state) => state.setPreference);
  const resolvedTheme = useResolvedTheme();
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);

  const allowedModules = searchableModules.filter((item) => !('adminOnly' in item) || ['SUPER_ADMIN','ADMIN'].includes(user?.role ?? ''));
  const normalizedSearch = search.trim().toLocaleLowerCase(locale);
  const searchResults = normalizedSearch ? allowedModules.filter((item) => t(item.key).toLocaleLowerCase(locale).includes(normalizedSearch)).slice(0,8) : [];

  const persistQuickPreference = (preference: 'locale' | 'theme', value: string) => {
    void api.patch('/settings/preferences', { [preference]: value }).catch(() => undefined);
  };
  const changeLocale = () => {
    const nextLocale = locale === 'ar' ? 'en' : 'ar';
    setPreference('locale', nextLocale);
    persistQuickPreference('locale', nextLocale);
    setSearch(''); setSearchOpen(false);
  };
  const changeTheme = () => {
    const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
    setPreference('theme', nextTheme);
    persistQuickPreference('theme', nextTheme);
  };
  const openModule = (path: string) => { navigate(path); setSearch(''); setSearchOpen(false); setMobileSearch(false); };
  const logout = async () => { await api.post('/auth/logout').catch(() => undefined); setUser(null); setCsrfToken(null); navigate('/login'); };

  const SearchBox = ({ mobile = false }: { mobile?: boolean }) => (
    <form className={`relative min-w-0 flex-1 ${mobile ? 'w-full' : ''}`} onSubmit={(event) => { event.preventDefault(); if (searchResults[0]) openModule(searchResults[0].to); }}>
      <Search className="pointer-events-none absolute top-1/2 -translate-y-1/2 muted ltr:left-3.5 rtl:right-3.5" size={18} />
      <input className="input w-full ltr:pl-10 rtl:pr-10" value={search} onFocus={() => setSearchOpen(true)} onBlur={() => window.setTimeout(() => setSearchOpen(false),120)} onChange={(event) => { setSearch(event.target.value); setSearchOpen(true); }} placeholder={t('search')} aria-label={t('search')} autoComplete="off" />
      {searchOpen && searchResults.length ? (
        <div className="absolute top-[calc(100%+0.5rem)] z-50 w-full overflow-hidden rounded-2xl border shadow-2xl" style={{ background:'var(--card-bg)', borderColor:'var(--border)' }}>
          {searchResults.map((item) => <button type="button" key={item.to} className="flex w-full items-center gap-3 px-4 py-3 text-start font-semibold hover:bg-primary-500/10" onMouseDown={(event) => event.preventDefault()} onClick={() => openModule(item.to)}><span className="grid h-8 w-8 place-items-center rounded-lg bg-primary-500/10 text-primary-500"><Search size={15}/></span><span>{t(item.key)}</span></button>)}
        </div>
      ) : null}
    </form>
  );

  return (
    <header className="topbar-shell sticky top-0 z-30 border-b backdrop-blur-xl" style={{ background:'var(--navbar-bg)', borderColor:'var(--border)' }}>
      <div className="flex min-h-[72px] items-center gap-2 px-3 sm:px-4 lg:px-6">
        <button type="button" className="topbar-action lg:hidden" aria-label={t('openMenu')} onClick={() => window.dispatchEvent(new Event('security-erp:open-navigation'))}><Menu size={22}/></button>
        <div className="hidden min-w-0 flex-1 md:block"><SearchBox /></div>
        <div className="flex items-center gap-1.5 md:ms-auto">
          <button type="button" className="topbar-action md:hidden" aria-label={t('search')} onClick={() => setMobileSearch((value) => !value)}>{mobileSearch ? <X size={20}/> : <Search size={20}/>}</button>
          <button type="button" className="topbar-action relative" title={t('notifications')} aria-label={t('notifications')} onClick={() => toast.info(t('noNewNotifications'))}><Bell size={20}/><span className="absolute end-2 top-2 h-2.5 w-2.5 rounded-full bg-danger ring-2 ring-white dark:ring-slate-800"/></button>
          <button type="button" className="topbar-action relative" onClick={changeLocale} title={t('language')} aria-label={t('language')}><Languages size={20}/><span className="absolute -bottom-0.5 text-[0.58rem] font-extrabold text-primary-500">{locale === 'ar' ? 'EN' : 'AR'}</span></button>
          <button type="button" className="topbar-action" onClick={changeTheme} title={t('theme')} aria-label={t('theme')}>{resolvedTheme === 'dark' ? <Sun size={20}/> : <Moon size={20}/>}</button>
          <div className="mx-1 hidden h-9 w-px sm:block" style={{background:'var(--border)'}}/>
          <div className="hidden min-w-0 text-end sm:block"><div className="max-w-40 truncate text-sm font-extrabold" style={{color:'var(--text-heading)'}}>{user?.fullName ?? user?.email}</div><div className="text-[0.7rem] font-semibold muted">{localizedEnumLabel(user?.role, locale)}</div></div>
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary-500 to-info text-sm font-extrabold text-white shadow-lg shadow-primary-500/20">{(user?.fullName ?? user?.email ?? 'U').slice(0,1)}</div>
          <button type="button" className="topbar-action text-danger" onClick={logout} title={t('logout')} aria-label={t('logout')}><LogOut size={19}/></button>
        </div>
      </div>
      {mobileSearch ? <div className="border-t px-3 pb-3 pt-2 md:hidden" style={{borderColor:'var(--border)'}}><SearchBox mobile /></div> : null}
    </header>
  );
}
