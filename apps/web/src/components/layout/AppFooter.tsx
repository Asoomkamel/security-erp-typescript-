import { ShieldCheck } from 'lucide-react';

export function AppFooter() {
  return (
    <footer className="app-footer no-print">
      <div className="flex items-center gap-2"><ShieldCheck size={16} className="text-primary-500" /><strong>درع الأمن</strong><span>Security ERP · v1.6.0</span></div>
      <div className="app-footer-status"><span /> النظام متصل</div>
    </footer>
  );
}
