/**
 * Lightweight accessible tooltip controller driven by [data-tooltip].
 */

export function initTooltips() {
  const tooltipEl = document.getElementById('tooltip-root');
  if (!tooltipEl) return () => {};

  let activeTarget = null;

  function show(target) {
    const text = target.getAttribute('data-tooltip');
    if (!text) return;
    activeTarget = target;
    tooltipEl.textContent = text;
    tooltipEl.hidden = false;

    const rect = target.getBoundingClientRect();
    const ttRect = tooltipEl.getBoundingClientRect();
    const top = Math.min(window.innerHeight - ttRect.height - 8, rect.bottom + 8);
    const left = Math.max(8, Math.min(window.innerWidth - ttRect.width - 8, rect.left + (rect.width - ttRect.width) / 2));

    tooltipEl.style.top = `${top}px`;
    tooltipEl.style.left = `${left}px`;
  }

  function hide() {
    activeTarget = null;
    tooltipEl.hidden = true;
  }

  function onPointerOver(e) {
    const target = e.target?.closest?.('[data-tooltip]');
    if (target && target !== activeTarget) {
      show(target);
    }
  }

  function onPointerOut(e) {
    if (!activeTarget) return;
    const related = e.relatedTarget?.closest?.('[data-tooltip]');
    if (related !== activeTarget) {
      hide();
    }
  }

  function onFocusIn(e) {
    const target = e.target?.closest?.('[data-tooltip]');
    if (target) show(target);
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') hide();
  }

  document.addEventListener('pointerover', onPointerOver);
  document.addEventListener('pointerout', onPointerOut);
  document.addEventListener('focusin', onFocusIn);
  document.addEventListener('focusout', hide);
  document.addEventListener('keydown', onKeyDown);
  window.addEventListener('scroll', hide, true);

  return () => {
    document.removeEventListener('pointerover', onPointerOver);
    document.removeEventListener('pointerout', onPointerOut);
    document.removeEventListener('focusin', onFocusIn);
    document.removeEventListener('focusout', hide);
    document.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('scroll', hide, true);
  };
}
