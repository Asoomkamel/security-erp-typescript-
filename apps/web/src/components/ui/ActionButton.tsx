import { LoaderCircle } from 'lucide-react';
import { useState, type MouseEvent, type ReactNode } from 'react';
import { toast } from 'sonner';

export type ActionTone = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

function errorMessage(error: unknown) {
  if (error && typeof error === 'object' && 'response' in error) {
    const response = (error as { response?: { data?: { message?: string | string[] } } }).response;
    const message = response?.data?.message;
    if (Array.isArray(message)) return message.join(', ');
    if (typeof message === 'string') return message;
  }
  return error instanceof Error ? error.message : 'تعذر تنفيذ الإجراء.';
}

export function ActionButton({
  label,
  children,
  onAction,
  disabled = false,
  tone = 'default',
  className = '',
}: {
  label: string;
  children: ReactNode;
  onAction: () => void | Promise<void>;
  disabled?: boolean;
  tone?: ActionTone;
  className?: string;
}) {
  const [running, setRunning] = useState(false);

  const handleClick = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (disabled || running) return;

    setRunning(true);
    try {
      await onAction();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setRunning(false);
    }
  };

  return (
    <button
      type="button"
      className={`action-button action-tone-${tone} ${className}`.trim()}
      aria-label={label}
      aria-busy={running}
      data-tooltip={label}
      title={label}
      disabled={disabled || running}
      onClick={(event) => void handleClick(event)}
    >
      {running ? <LoaderCircle size={17} className="animate-spin" aria-hidden="true" /> : children}
    </button>
  );
}
