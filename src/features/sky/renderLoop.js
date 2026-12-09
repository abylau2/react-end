// Shared animation loop for the canvas scenes: it stops drawing when the canvas is off screen
// or the tab is hidden, so pages with several animated canvases stay smooth.
// `fps` (number or function) caps the rate for slow ambient scenes; drawing at 30 fps halves their cost.
export function startLoop(canvas, draw, fps) {
  let raf = 0, visible = true, running = true, last = 0;
  const tick = (now) => {
    raf = 0; if (!running) return;
    const cap = typeof fps === 'function' ? fps() : fps;
    if (visible && !document.hidden && (!cap || now - last >= 1000 / cap - 4)) { last = now; draw(now); }
    schedule();
  };
  const schedule = () => { if (!raf && running && visible && !document.hidden) raf = requestAnimationFrame(tick); };
  const io = typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver((es) => { visible = es[0].isIntersecting; schedule(); }, { rootMargin: '80px' })
    : null;
  if (io) io.observe(canvas);
  const onVis = () => schedule();
  document.addEventListener('visibilitychange', onVis);
  schedule();
  return () => { running = false; if (raf) cancelAnimationFrame(raf); if (io) io.disconnect(); document.removeEventListener('visibilitychange', onVis); };
}

/** Full-screen backgrounds don't need retina resolution; 1.5x is indistinguishable and ~45% fewer pixels. */
export const bgDpr = () => Math.min(window.devicePixelRatio || 1, 1.5);
