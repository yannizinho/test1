/* Line chart with touch scrubbing. */
'use strict';
const Chart = {
  path(vals, w, h, pad = 4) {
    const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
    return vals.map((v, i) => [i / (vals.length - 1) * w, hi === lo ? h / 2 : pad + (1 - (v - lo) / span) * (h - 2 * pad)]);
  },
  line: pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join(''),
  spark(vals, up) {
    if (!vals || vals.length < 2) return '<span class="spark"></span>';
    const s = vals.filter((_, i) => i % 6 === 0 || i === vals.length - 1);
    return `<svg class="spark ${up ? 'up' : 'down'}" viewBox="0 0 64 26" aria-hidden="true"><path d="${Chart.line(Chart.path(s, 64, 26, 3))}"/></svg>`;
  },
  // onScrub(point|null) is called while a finger or mouse moves over the chart.
  mount(el, series, color, onScrub) {
    const W = 600, H = 200, pts = Chart.path(series.map(p => p[1]), W, H, 12), d = Chart.line(pts);
    const id = 'g' + Math.random().toString(36).slice(2);
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${color};stop-opacity:.34"/><stop offset="1" style="stop-color:${color};stop-opacity:0"/></linearGradient></defs><path d="${d}L${W} ${H}L0 ${H}Z" fill="url(#${id})"/><path class="ln" pathLength="1" d="${d}" style="stroke:${color}"/></svg><i class="cur"></i><i class="dot" style="background:${color}"></i>`;
    const cur = el.querySelector('.cur'), dot = el.querySelector('.dot');
    const move = e => {
      const r = el.getBoundingClientRect(), i = Math.max(0, Math.min(pts.length - 1, Math.round((e.clientX - r.left) / r.width * (pts.length - 1))));
      const x = pts[i][0] / W * r.width;
      cur.style.transform = `translateX(${x}px)`; dot.style.transform = `translate(${x}px,${pts[i][1] / H * r.height}px)`;
      el.classList.add('scrub'); onScrub(series[i], series[0]);
    };
    const end = () => { if (el.classList.contains('scrub')) { el.classList.remove('scrub'); onScrub(null); } };
    el.onpointerdown = e => { try { el.setPointerCapture(e.pointerId); } catch (x) { /* pointer already gone */ } move(e); };
    el.onpointermove = e => { if (e.pointerType === 'mouse' || e.buttons) move(e); };
    el.onpointerup = el.onpointercancel = el.onpointerleave = end;
  }
};
