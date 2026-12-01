/* Geometry is shared by targeting, the cutter AI, capture and the renderer. */
'use strict';
((T) => {
  const C = T.C;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const area = (p) => Math.abs(cross(p[0], p[1], p[2])) / 2;
  const inside = (p, v) => {
    const a = cross(v[0], v[1], p), b = cross(v[1], v[2], p), c = cross(v[2], v[0], p);
    return !((a < -0.001 || b < -0.001 || c < -0.001) && (a > 0.001 || b > 0.001 || c > 0.001));
  };
  const nearest = (p, a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return { x: a.x + dx * t, y: a.y + dy * t };
  };
  const clamp = (p, margin = 0) => {
    const dx = p.x - C.cx, dy = p.y - C.cy, d = Math.hypot(dx, dy), r = C.radius - margin;
    return d <= r ? { x: p.x, y: p.y } : { x: C.cx + dx / d * r, y: C.cy + dy / d * r };
  };
  const targetPin = (p, aim) => {
    const dx = aim.x - p.x, dy = aim.y - p.y, d = Math.hypot(dx, dy) || 1;
    return clamp({ x: p.x + dx / d * Math.min(C.pinReach, d), y: p.y + dy / d * Math.min(C.pinReach, d) }, 5);
  };
  T.G = { distance, cross, area, inside, nearest, clamp, targetPin };
})(globalThis.Thunderloom);
