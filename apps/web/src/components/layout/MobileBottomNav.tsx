import { Building2, CalendarDays, Gauge, Menu, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';

const items = [
  { to: '/', key: 'dashboard', icon: Gauge, end: true },
  { to: '/schedules', key: 'schedules', icon: CalendarDays, end: false },
  { to: '/clients', key: 'clients', icon: Building2, end: false },
  { to: '/workers', key: 'workers', icon: ShieldCheck, end: false },
] as const;

export function MobileBottomNav() {
  const { t } = useTranslation();
  return (
    <nav className="mobile-bottom-nav lg:hidden" aria-label={t('mobileNavigation')}>
      {items.map((item) => (
        <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `mobile-bottom-link ${isActive ? 'active' : ''}`}>
          <item.icon size={20} />
          <span>{t(item.key)}</span>
        </NavLink>
      ))}
      <button type="button" className="mobile-bottom-link" onClick={() => window.dispatchEvent(new Event('security-erp:open-navigation'))}>
        <Menu size={20} />
        <span>{t('more')}</span>
      </button>
    </nav>
  );
}
