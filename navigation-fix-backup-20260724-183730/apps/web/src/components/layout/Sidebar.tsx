import {
  BarChart3,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ReceiptText,
  HandCoins,
  Warehouse,
  FileSpreadsheet,
  FileText,
  Gauge,
  Menu,
  MessageSquareWarning,
  Settings,
  ShieldCheck,
  Users,
  GitBranch,
  UserCog,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useUiStore } from '../../stores/ui-store';
import { useEffect, useRef, useState } from 'react';
import { useAuthStore } from '../../stores/auth-store';

const groups = [
  {
    label: 'OPERATIONS',
    items: [
      { to: '/', key: 'dashboard', icon: Gauge },
      { to: '/schedules', key: 'schedules', icon: CalendarDays },
      { to: '/attendance', key: 'attendance', icon: FileSpreadsheet },
      { to: '/confirmations', key: 'confirmations', icon: ClipboardCheck },
      { to: '/incidents', key: 'incidents', icon: MessageSquareWarning },
    ],
  },
  {
    label: 'HR & GUARDS',
    items: [
      { to: '/workers', key: 'workers', icon: ShieldCheck },
      { to: '/evaluations', key: 'evaluations', icon: ClipboardCheck },
    ],
  },
  {
    label: 'CLIENTS',
    items: [
      { to: '/clients', key: 'clients', icon: Building2 },
      { to: '/quotations', key: 'quotations', icon: FileText },
      { to: '/contracts', key: 'contracts', icon: BriefcaseBusiness },
      { to: '/amendments', key: 'amendments', icon: FileText },
      { to: '/invoices', key: 'invoices', icon: ReceiptText },
    ],
  },
  {
    label: 'REPORTS',
    items: [
      { to: '/reports', key: 'reports', icon: BarChart3 },
      { to: '/settings', key: 'settings', icon: Settings },
    ],
  },
  {
    label: 'ADMINISTRATION',
    adminOnly: true,
    items: [
      { to: '/branches', key: 'branches', icon: GitBranch },
      { to: '/users', key: 'users', icon: UserCog },
    ],
  },
];

export function Sidebar() {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const locale = useUiStore((state) => state.locale);
  const theme = useUiStore((state) => state.sidebarTheme);
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const width = useUiStore((state) => state.sidebarWidth);
  const setPreference = useUiStore((state) => state.setPreference);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dragging = useRef(false);

  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (!dragging.current || collapsed) return;
      const viewport = window.innerWidth;
      const candidate = locale === 'ar' ? viewport - event.clientX : event.clientX;
      setPreference('sidebarWidth', Math.max(220, Math.min(420, candidate)));
    };
    const up = () => { dragging.current = false; };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, [collapsed, locale, setPreference]);

  const dark = theme !== 'light';
  const asideClass = dark
    ? 'bg-[#283046] text-[#d0d2d6] border-[#3b4253]'
    : 'bg-white text-[#5e5873] border-[#ebe9f1]';

  return (
    <>
      <button className="fixed top-4 z-50 rounded-lg bg-primary-500 p-2 text-white lg:hidden ltr:left-4 rtl:right-4" onClick={() => setMobileOpen(true)}>
        <Menu size={20} />
      </button>
      {mobileOpen ? <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setMobileOpen(false)} /> : null}
      <aside
        className={`fixed inset-y-0 z-50 flex flex-col border-e transition-transform duration-200 ${asideClass} ${mobileOpen ? 'translate-x-0' : 'ltr:-translate-x-full rtl:translate-x-full'} lg:translate-x-0`}
        style={{ width: collapsed ? 80 : width, insetInlineStart: 0 }}
      >
        <div className="flex h-16 items-center justify-between border-b px-4" style={{ borderColor: 'inherit' }}>
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-500 text-white"><ShieldCheck size={22} /></div>
            {!collapsed ? <div><div className="font-bold">درع الأمن</div><div className="text-xs opacity-60">Security ERP</div></div> : null}
          </div>
          {!collapsed ? (
            <button className="rounded-lg p-2 hover:bg-white/10" onClick={() => setPreference('sidebarCollapsed', true)}>
              {locale === 'ar' ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            </button>
          ) : null}
        </div>
        <nav className="flex-1 overflow-y-auto p-3">
          {groups.filter((group) => !group.adminOnly || ['SUPER_ADMIN', 'ADMIN'].includes(user?.role ?? '')).map((group) => (
            <div key={group.label} className="mb-5">
              {!collapsed ? <div className="mb-2 px-3 text-[11px] font-semibold tracking-[0.14em] opacity-50">{group.label}</div> : null}
              <div className="space-y-1">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    title={collapsed ? t(item.key) : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 transition ${isActive ? 'bg-primary-500 text-white shadow-md shadow-primary-500/25' : 'hover:bg-primary-500/10'}`}
                  >
                    <item.icon size={19} className="shrink-0" />
                    {!collapsed ? <span className="truncate">{t(item.key)}</span> : null}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
        {collapsed ? (
          <button className="m-3 rounded-lg bg-primary-500/10 p-3 text-primary-500" onClick={() => setPreference('sidebarCollapsed', false)}>
            {locale === 'ar' ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
          </button>
        ) : null}
        {!collapsed ? (
          <div
            role="separator"
            aria-label="Resize sidebar"
            onPointerDown={() => { dragging.current = true; }}
            className="absolute inset-y-0 w-1 cursor-col-resize hover:bg-primary-500/40 ltr:right-0 rtl:left-0"
          />
        ) : null}
      </aside>
    </>
  );
}
