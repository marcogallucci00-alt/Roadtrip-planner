// Horizontal "swipe to change page" gesture, built on touch events so that,
// once the gesture is recognised as horizontal, native scrolling can be
// cancelled (pointer events can't do that reliably on iOS Safari).
//
// It stays out of the way of anything that already owns horizontal motion:
// the map, swipe-to-reveal stop cards, drag & drop handles, horizontally
// scrolling chip rows, form fields and open dialogs.

const IGNORE =
  '.leaflet-container, .stop-card, [data-dnd-handle], .day-tabs, .filters, .scroll-x, input, textarea, select, [role="dialog"], [data-no-swipe]';

/**
 * @param {HTMLElement} node
 * @param {{
 *   enabled: () => boolean,
 *   canGo: (dir: 1 | -1) => boolean,
 *   onDrag: (dx: number, progress: number) => void,
 *   onRelease: (dir: 1 | -1 | 0) => void,
 * }} opts
 */
export function swipePages(node, opts) {
  let startX = 0;
  let startY = 0;
  let startT = 0;
  let lock = /** @type {null | 'h' | 'v'} */ (null);
  let lastDx = 0;

  function onStart(e) {
    lock = 'v';
    if (e.touches.length !== 1 || !opts.enabled()) return;
    if (e.target instanceof Element && e.target.closest(IGNORE)) return;
    if (document.querySelector('[role="dialog"]')) return;
    const t = e.touches[0];
    startX = t.clientX;
    startY = t.clientY;
    startT = performance.now();
    lastDx = 0;
    lock = null;
  }

  function onMove(e) {
    if (lock === 'v') return;
    const t = e.touches[0];
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;
    if (lock === null) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      lock = Math.abs(dx) > Math.abs(dy) * 1.4 ? 'h' : 'v';
      if (lock === 'v') return;
    }
    if (e.cancelable) e.preventDefault();
    const dir = dx < 0 ? 1 : -1; // swiping left reveals the next page
    // Past the first/last page the content only gives a little, rubber-band style.
    const eff = opts.canGo(dir) ? dx : dx * 0.22;
    lastDx = eff;
    opts.onDrag(eff, Math.max(-1, Math.min(1, -eff / node.clientWidth)));
  }

  function onEnd() {
    if (lock !== 'h') return;
    lock = 'v';
    const elapsed = Math.max(1, performance.now() - startT);
    const velocity = Math.abs(lastDx) / elapsed; // px per ms
    const dir = lastDx < 0 ? 1 : -1;
    const farEnough = Math.abs(lastDx) > node.clientWidth * 0.25;
    const flicked = velocity > 0.45 && Math.abs(lastDx) > 40;
    opts.onRelease(opts.canGo(dir) && (farEnough || flicked) ? dir : 0);
  }

  function onCancel() {
    if (lock === 'h') opts.onRelease(0);
    lock = 'v';
  }

  node.addEventListener('touchstart', onStart, { passive: true });
  node.addEventListener('touchmove', onMove, { passive: false });
  node.addEventListener('touchend', onEnd, { passive: true });
  node.addEventListener('touchcancel', onCancel, { passive: true });

  return {
    update(next) {
      opts = next;
    },
    destroy() {
      node.removeEventListener('touchstart', onStart);
      node.removeEventListener('touchmove', onMove);
      node.removeEventListener('touchend', onEnd);
      node.removeEventListener('touchcancel', onCancel);
    },
  };
}
