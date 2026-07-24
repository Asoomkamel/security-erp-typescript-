import {
  BarChart3,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileSpreadsheet,
  FileText,
  Gauge,
  GitBranch,
  MessageSquareWarning,
  ReceiptText,
  Settings,
  ShieldCheck,
  UserCog,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import { useAuthStore } from '../../stores/auth-store';
import { useUiStore } from '../../stores/ui-store';

type Tone = 'violet' | 'cyan' | 'green' | 'orange' | 'pink';
type NavigationItem = { to: string; key: string; icon: LucideIcon; tone: Tone };
type NavigationGroup = { labelKey: string; adminOnly?: boolean; items: NavigationItem[] };

const groups: NavigationGroup[] = [
  { labelKey: 'nav.operations', items: [
    { to: '/', key: 'dashboard', icon: Gauge, tone: 'violet' },
    { to: '/schedules', key: 'schedules', icon: CalendarDays, tone: 'cyan' },
    { to: '/attendance', key: 'attendance', icon: FileSpreadsheet, tone: 'green' },
    { to: '/confirmations', key: 'confirmations', icon: ClipboardCheck, tone: 'orange' },
    { to: '/incidents', key: 'incidents', icon: MessageSquareWarning, tone: 'pink' },
  ]},
  { labelKey: 'nav.hrGuards', items: [
    { to: '/workers', key: 'workers', icon: ShieldCheck, tone: 'violet' },
    { to: '/evaluations', key: 'evaluations', icon: ClipboardCheck, tone: 'cyan' },
    { to: '/providers', key: 'providers', icon: Building2, tone: 'green' },
    { to: '/settlements', key: 'settlements', icon: ReceiptText, tone: 'orange' },
  ]},
  { labelKey: 'nav.clients', items: [
    { to: '/clients', key: 'clients', icon: Building2, tone: 'cyan' },
    { to: '/quotations', key: 'quotations', icon: FileText, tone: 'violet' },
    { to: '/contracts', key: 'contracts', icon: BriefcaseBusiness, tone: 'green' },
    { to: '/amendments', key: 'amendments', icon: FileText, tone: 'orange' },
    { to: '/invoices', key: 'invoices', icon: ReceiptText, tone: 'pink' },
  ]},
  { labelKey: 'nav.reports', items: [
    { to: '/reports', key: 'reports', icon: BarChart3, tone: 'cyan' },
    { to: '/settings', key: 'settings', icon: Settings, tone: 'violet' },
  ]},
  { labelKey: 'nav.administration', adminOnly: true, items: [
    { to: '/branches', key: 'branches', icon: GitBranch, tone: 'green' },
    { to: '/users', key: 'users', icon: UserCog, tone: 'orange' },
  ]},
];

export function Sidebar() {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const locale = useUiStore((state) => state.locale);
  const sidebarTheme = useUiStore((state) => state.sidebarTheme);
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const width = useUiStore((state) => state.sidebarWidth);
  const setPreference = useUiStore((state) => state.setPreference);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dragging = useRef(false);

  useEffect(() => {
    const open = () => setMobileOpen(true);
    window.addEventListener('security-erp:open-navigation', open);
    return () => window.removeEventListener('security-erp:open-navigation', open);
  }, []);

  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (!dragging.current || collapsed || window.innerWidth < 1024) return;
      const candidate = locale === 'ar' ? window.innerWidth - event.clientX : event.clientX;
      const maximum = Math.max(280, Math.min(380, window.innerWidth - 720));
      setPreference('sidebarWidth', Math.max(240, Math.min(maximum, candidate)));
    };
    const stop = () => {
      dragging.current = false;
      document.body.style.removeProperty('user-select');
      document.body.style.removeProperty('cursor');
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
  }, [collapsed, locale, setPreference]);

  useEffect(() => {
    const closeOnDesktop = () => { if (window.innerWidth >= 1024) setMobileOpen(false); };
    window.addEventListener('resize', closeOnDesktop);
    return () => window.removeEventListener('resize', closeOnDesktop);
  }, []);

  const showLabels = !collapsed || mobileOpen;
  const sidebarClass = sidebarTheme === 'light'
    ? 'bg-white text-[#4b4660] border-[#e8e5f0]'
    : sidebarTheme === 'dark'
      ? 'bg-[#111827] text-[#f1eff8] border-[#2d3a4f]'
      : 'bg-[#27324a] text-[#f4f1fb] border-[#3b4862]';

  return (
    <>
      {mobileOpen ? (
        <button type="button" className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-[2px] lg:hidden" aria-label={t('closeMenu')} onClick={() => setMobileOpen(false)} />
      ) : null}

      <aside
        className={`app-sidebar fixed inset-y-0 z-[70] flex flex-col border-e transition-[transform,width] duration-200 ${sidebarClass} ${mobileOpen ? 'is-mobile-open' : ''}`}
        style={{ inlineSize: collapsed ? 80 : width, insetInlineStart: 0 }}
      >
        <div className="flex min-h-[76px] shrink-0 items-center justify-between border-b px-4" style={{ borderColor: 'inherit' }}>
          <div className="flex min-w-0 items-center gap-3 overflow-hidden">
            <div className="sidebar-brand-icon grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-white"><ShieldCheck size={25} /></div>
            {showLabels ? <div className="min-w-0"><div className="truncate text-[1.02rem] font-extrabold">{t('brand')}</div><div className="truncate text-[0.72rem] font-semibold opacity-65">{t('brandSubtitle')}</div></div> : null}
          </div>
          {showLabels ? <button type="button" className="rounded-xl p-2.5 hover:bg-white/10 lg:hidden" aria-label={t('closeMenu')} onClick={() => setMobileOpen(false)}><X size={20} /></button> : null}
          {!collapsed ? <button type="button" className="hidden rounded-xl p-2.5 hover:bg-white/10 lg:inline-flex" aria-label={t('collapseSidebar')} onClick={() => setPreference('sidebarCollapsed', true)}>{locale === 'ar' ? <ChevronRight size={19} /> : <ChevronLeft size={19} />}</button> : null}
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4">
          {groups.filter((group) => !group.adminOnly || ['SUPER_ADMIN','ADMIN'].includes(user?.role ?? '')).map((group) => (
            <div key={group.labelKey} className="mb-5">
              {showLabels ? <div className="sidebar-section-label mb-2 px-3">{t(group.labelKey)}</div> : null}
              <div className="space-y-1.5">
                {group.items.map((item) => (
                  <NavLink key={item.to} to={item.to} end={item.to === '/'} title={collapsed ? t(item.key) : undefined} onClick={() => setMobileOpen(false)} className={({isActive}) => `sidebar-link sidebar-tone-${item.tone} flex items-center gap-3 px-2.5 py-2 ${isActive ? 'active' : 'hover:bg-white/10'}`}>
                    <span className="sidebar-link-icon"><item.icon size={19} /></span>
                    {showLabels ? <span className="truncate">{t(item.key)}</span> : null}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {collapsed && !mobileOpen ? (
          <div className="shrink-0 border-t p-3" style={{ borderColor: 'inherit' }}>
            <button type="button" className="hidden w-full rounded-xl bg-primary-500/10 p-3 text-primary-500 lg:block" aria-label={t('expandSidebar')} onClick={() => setPreference('sidebarCollapsed', false)}>{locale === 'ar' ? <ChevronLeft size={21} className="mx-auto" /> : <ChevronRight size={21} className="mx-auto" />}</button>
          </div>
        ) : null}

        {!collapsed ? <div role="separator" aria-label={t('resizeSidebar')} onPointerDown={(event) => { event.preventDefault(); dragging.current = true; document.body.style.setProperty('user-select','none'); document.body.style.setProperty('cursor','col-resize'); }} className="absolute inset-y-0 hidden w-2 cursor-col-resize hover:bg-primary-500/30 lg:block ltr:right-0 rtl:left-0" /> : null}
      </aside>
    </>
  );
}
