// Timeline of a demo page. Everything on screen is a function of t (seconds), so the page plays
// live in a browser and is filmed frame by frame without drift.
//   <section class="scene" data-from="0" data-to="5">      shown between two instants
//   <p data-at="1.2" data-out="4" data-fx="rise">          enters at 1.2 s, leaves at 4 s (fx: rise, fade, wipe, pop, type)
//   DEMO.cursor = [[t, x, y, 'click'], ...]                 pointer path, in stage pixels
//   DEMO.onSeek = (t) => { ... }                            anything else, computed from t only
(() => {
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const ease = (x) => 1 - (1 - clamp(x)) ** 4;
  const smooth = (x) => { const c = clamp(x); return c * c * (3 - 2 * c); };
  const D = (window.DEMO = Object.assign({ duration: 45, cursor: [], onSeek: null }, window.DEMO, { ease, smooth, clamp }));
  const num = (el, k, d) => (el.dataset[k] === undefined ? d : Number(el.dataset[k]));
  let scenes, parts, pointer;
  const collect = () => {
    scenes = [...document.querySelectorAll('.scene')].map((el) => ({ el, a: num(el, 'from', 0), b: num(el, 'to', Infinity) }));
    parts = [...document.querySelectorAll('[data-at]')].map((el) => ({ el, a: num(el, 'at', 0), b: num(el, 'out', Infinity), d: num(el, 'dur', 0.6), fx: el.dataset.fx || 'rise', text: el.dataset.fx === 'type' ? el.textContent : null }));
    pointer = document.getElementById('cursor');
  };
  D.seek = (t) => {
    if (!scenes) collect();
    for (const s of scenes) s.el.style.visibility = t >= s.a && t < s.b ? 'visible' : 'hidden';
    for (const p of parts) {
      const i = ease((t - p.a) / p.d);
      const o = 1 - smooth((t - p.b) / 0.3);
      const st = p.el.style;
      if (p.fx === 'type') { st.opacity = t >= p.a ? o : 0; p.el.textContent = p.text.slice(0, Math.round(p.text.length * clamp((t - p.a) / p.d))) || '\u00a0'; continue; }
      st.opacity = (p.fx === 'wipe' ? (t >= p.a ? 1 : 0) : i) * o;
      if (p.fx === 'rise') st.transform = `translateY(${(1 - i) * 36}px)`;
      if (p.fx === 'pop') st.transform = `scale(${0.86 + 0.14 * i})`;
      if (p.fx === 'wipe') st.clipPath = `inset(-10% ${(1 - i) * 100}% -10% 0)`;
    }
    if (pointer) {
      const c = D.cursor;
      const k = c.findIndex((f) => f[0] > t);
      if (!c.length || t < c[0][0] || (k === -1 && t > c.at(-1)[0] + 1.2)) pointer.style.opacity = 0;
      else {
        const [p, q] = k === -1 ? [c.at(-1), c.at(-1)] : [c[k - 1], c[k]];
        const u = q[0] === p[0] ? 1 : smooth((t - p[0]) / (q[0] - p[0]));
        const press = c.reduce((m, f) => (f[3] === 'click' ? Math.max(m, 1 - Math.min(1, Math.abs(t - f[0]) / 0.18)) : m), 0);
        pointer.style.opacity = 1;
        pointer.style.transform = `translate(${p[1] + (q[1] - p[1]) * u}px, ${p[2] + (q[2] - p[2]) * u}px) scale(${1 - 0.22 * press})`;
      }
    }
    D.onSeek?.(t);
  };
  addEventListener('DOMContentLoaded', () => {
    collect();
    if (location.hash === '#film') return D.seek(0);
    const stage = document.getElementById('stage');
    const fit = () => { stage.style.transform = `scale(${Math.min(innerWidth / 1920, innerHeight / 1080)})`; };
    addEventListener('resize', fit); fit();
    const t0 = performance.now();
    const tick = (n) => { D.seek(((n - t0) / 1000) % (D.duration + 1.5)); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
})();
