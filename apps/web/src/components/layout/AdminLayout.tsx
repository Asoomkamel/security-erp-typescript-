import type { CSSProperties } from 'react';
import { Outlet } from 'react-router-dom';
import { useUiStore } from '../../stores/ui-store';
import { AppFooter } from './AppFooter';
import { MobileBottomNav } from './MobileBottomNav';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

type ShellStyle = CSSProperties & { '--sidebar-width': string };

export function AdminLayout() {
  const locale = useUiStore((state) => state.locale);
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const width = useUiStore((state) => state.sidebarWidth);
  const effectiveWidth = collapsed ? 80 : width;

  return (
    <div className="app-shell min-h-screen" style={{ '--sidebar-width': `${effectiveWidth}px` } as ShellStyle}>
      <Sidebar />
      <main className="app-main">
        <Topbar />
        <div className="app-content">
          <div className="page-content"><Outlet key={locale} /></div>
          <AppFooter />
        </div>
      </main>
      <MobileBottomNav />
    </div>
  );
}
