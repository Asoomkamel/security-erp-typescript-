import { X } from 'lucide-react';
import { useEffect } from 'react';

export function Modal({ open, title, onClose, children, width = 'max-w-2xl' }: { open: boolean; title: string; onClose: () => void; children: React.ReactNode; width?: string }) {
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = previous; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-overlay fixed inset-0 z-[100] grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm" onMouseDown={onClose}>
      <section className={`modal-panel card max-h-[90vh] w-full overflow-auto p-0 ${width}`} onMouseDown={(event) => event.stopPropagation()}>
        <header className="sticky top-0 z-10 flex items-center justify-between border-b px-5 py-4" style={{ background: 'color-mix(in srgb, var(--card-bg) 95%, transparent)', borderColor: 'var(--border)', backdropFilter: 'blur(14px)' }}>
          <h2 className="card-title">{title}</h2>
          <button type="button" className="topbar-action" aria-label="Close" onClick={onClose}><X size={20} /></button>
        </header>
        <div className="modal-body p-5">{children}</div>
      </section>
    </div>
  );
}
