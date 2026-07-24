import { useEffect, useState } from 'react';

const selector = [
  '[data-tooltip]',
  'button[aria-label]',
  'a[aria-label]',
  '[role="button"][aria-label]',
].join(',');

function normalize(value: string | null | undefined) {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

function readLabel(element: HTMLElement) {
  return (
    normalize(element.dataset.tooltip) ||
    normalize(element.getAttribute('aria-label')) ||
    normalize(element.getAttribute('title'))
  );
}

export function GlobalButtonTooltips() {
  const [tooltip, setTooltip] = useState<{ label: string; left: number; top: number }>();

  useEffect(() => {
    const show = (target: EventTarget | null) => {
      const element = target instanceof Element ? target.closest<HTMLElement>(selector) : null;
      if (!element || element.matches(':disabled')) return;
      const label = readLabel(element);
      if (!label) return;
      const rect = element.getBoundingClientRect();
      setTooltip({ label, left: rect.left + rect.width / 2, top: Math.max(12, rect.top - 10) });
    };

    const hide = () => setTooltip(undefined);
    const onMouseOver = (event: MouseEvent) => show(event.target);
    const onMouseOut = (event: MouseEvent) => {
      const from = event.target instanceof Element ? event.target.closest(selector) : null;
      const to = event.relatedTarget instanceof Element ? event.relatedTarget.closest(selector) : null;
      if (from && from === to) return;
      hide();
    };
    const onFocusIn = (event: FocusEvent) => show(event.target);
    const onFocusOut = hide;

    document.addEventListener('mouseover', onMouseOver);
    document.addEventListener('mouseout', onMouseOut);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);

    return () => {
      document.removeEventListener('mouseover', onMouseOver);
      document.removeEventListener('mouseout', onMouseOut);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, []);

  return tooltip ? (
    <div
      className="global-tooltip-bubble"
      role="tooltip"
      style={{ left: tooltip.left, top: tooltip.top }}
    >
      {tooltip.label}
    </div>
  ) : null;
}
