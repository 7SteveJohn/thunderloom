/* All visual assets are drawn here: ink, engraved brass, glass, creatures and typography. */
'use strict';
((T) => {
  const { C, G } = T;
  const TAU = Math.PI * 2;
  const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
  const score = (n) => String(n).padStart(6, '0');
  const lerp = (a, b, t) => a + (b - a) * t;

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.stars = [];
      const rand = T.random(42179);
      for (let i = 0; i < 140; i++) this.stars.push({ x: rand() * C.width, y: 90 + rand() * 350, r: rand() > 0.93 ? 1.1 : 0.5, a: 0.13 + rand() * 0.35 });
    }
    resize() {
      const ratio = Math.min(2, globalThis.devicePixelRatio || 1);
      const width = Math.round(C.width * ratio), height = Math.round(C.height * ratio);
      if (this.canvas.width !== width || this.canvas.height !== height) { this.canvas.width = width; this.canvas.height = height; }
      this.ratio = ratio;
    }
    text(label, x, y, size = 12, color = C.paper, options = {}) {
      const c = this.ctx;
      c.save();
      c.font = `${options.italic ? 'italic ' : ''}${options.weight || '400'} ${size}px ${options.serif ? 'Georgia, Times New Roman, serif' : 'Arial, Helvetica, sans-serif'}`;
      c.fillStyle = color;
      c.textAlign = options.align || 'left';
      c.textBaseline = 'alphabetic';
      if (options.tracking) {
        const widths = [...label].map((letter) => c.measureText(letter).width);
        const total = widths.reduce((a, b) => a + b, 0) + (label.length - 1) * options.tracking;
        let pos = options.align === 'center' ? x - total / 2 : options.align === 'right' ? x - total : x;
        c.textAlign = 'left';
        [...label].forEach((letter, i) => { c.fillText(letter, pos, y); pos += widths[i] + options.tracking; });
      } else c.fillText(label, x, y);
      c.restore();
    }
    line(a, b, color, width = 1, dash = []) {
      const c = this.ctx;
      c.beginPath(); c.setLineDash(dash); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.strokeStyle = color; c.lineWidth = width; c.stroke(); c.setLineDash([]);
    }
    circle(x, y, r, stroke, width = 1, fill = null) {
      const c = this.ctx;
      c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU);
      if (fill) { c.fillStyle = fill; c.fill(); }
      if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
    }
    polygon(points, fill, stroke = null, width = 1) {
      const c = this.ctx;
      c.beginPath(); c.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) c.lineTo(points[i].x, points[i].y);
      c.closePath();
      if (fill) { c.fillStyle = fill; c.fill(); }
      if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
    }
    diamond(x, y, r, fill, stroke) { this.polygon([{ x, y: y - r }, { x: x + r * 0.7, y }, { x, y: y + r }, { x: x - r * 0.7, y }], fill, stroke); }
    background(s) {
      const c = this.ctx;
      c.fillStyle = C.ink; c.fillRect(0, 0, C.width, C.height);
      const wash = c.createRadialGradient(C.cx, C.cy, 30, C.cx, C.cy, 630);
      wash.addColorStop(0, '#142b3b'); wash.addColorStop(0.42, '#0c1829'); wash.addColorStop(1, '#080e1d');
      c.fillStyle = wash; c.fillRect(0, 76, C.width, 372);
      for (const star of this.stars) this.circle(star.x, star.y, star.r, null, 0, rgba('#bbd6df', star.a));
      this.line({ x: 32, y: 101 }, { x: 32, y: 123 }, '#33404a');
      this.line({ x: 32, y: 101 }, { x: 49, y: 101 }, '#33404a');
      this.line({ x: 1248, y: 101 }, { x: 1248, y: 123 }, '#33404a');
      this.line({ x: 1231, y: 101 }, { x: 1248, y: 101 }, '#33404a');
    }
    loom(s, end = false) {
      const c = this.ctx;
      const glow = c.createRadialGradient(C.cx, C.cy, 50, C.cx, C.cy, C.radius + 30);
      glow.addColorStop(0, '#142637'); glow.addColorStop(0.85, '#0b1726'); glow.addColorStop(1, '#080e1d');
      this.circle(C.cx, C.cy, C.radius, '#2e474e', 1, glow);
      c.save();
      this.circle(C.cx, C.cy, C.radius - 1, null, 0);
      c.clip();
      for (let r = 45; r < C.radius; r += 42) {
        c.setLineDash([1, 7]); this.circle(C.cx, C.cy, r, '#233b46', 0.8); c.setLineDash([]);
      }
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU;
        this.line({ x: C.cx + Math.cos(a) * 16, y: C.cy + Math.sin(a) * 16 }, { x: C.cx + Math.cos(a) * C.radius, y: C.cy + Math.sin(a) * C.radius }, '#142b37', 0.7);
      }
      for (const pane of s.panes) this.glass(pane, end);
      c.restore();
      this.circle(C.cx, C.cy, C.radius + 4, '#9b855c', 1.5);
      this.circle(C.cx, C.cy, C.radius + 9, '#314047', 1);
      this.circle(C.cx, C.cy, C.radius + 14, '#796d53', 0.8);
      for (let i = 0; i < 96; i++) {
        const a = i / 96 * TAU;
        const r = C.radius + 4, length = i % 8 === 0 ? 9 : i % 4 === 0 ? 5 : 2.5;
        this.line({ x: C.cx + Math.cos(a) * (r + length), y: C.cy + Math.sin(a) * (r + length) }, { x: C.cx + Math.cos(a) * r, y: C.cy + Math.sin(a) * r }, i % 8 === 0 ? '#b69b6a' : '#535448', 0.9);
      }
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        this.diamond(C.cx + Math.cos(a) * (C.radius + 14), C.cy + Math.sin(a) * (C.radius + 14), 3, C.brass);
      }
    }
    glass(pane, end) {
      const c = this.ctx, age = pane.age;
      const fresh = Math.max(0, 1 - age / 1.4);
      const strength = end ? 0.28 : 0.10;
      const alpha = strength + fresh * 0.45;
      // Offset each pane's internal lead junction: overlapping real catches
      // create an asymmetric rose rather than a stack of identical spokes.
      const center = { x: pane.centroid.x + Math.cos(pane.variant * TAU) * 24, y: pane.centroid.y + Math.sin(pane.variant * TAU) * 24 };
      const points = pane.points;
      const g = c.createLinearGradient(points[0].x, points[0].y, points[2].x, points[2].y);
      g.addColorStop(0, rgba(pane.color, alpha * 1.5)); g.addColorStop(0.6, rgba(pane.color, alpha)); g.addColorStop(1, rgba(pane.color, alpha * 0.35));
      this.polygon(points, g, rgba('#040b17', 0.9), 3.6);
      for (let i = 0; i < 3; i++) {
        const a = points[i], b = points[(i + 1) % 3], mid = { x: lerp(a.x, b.x, 0.5), y: lerp(a.y, b.y, 0.5) };
        const color = C.colors[(Math.floor(pane.variant * 6) + i) % C.colors.length];
        this.polygon([a, mid, center], rgba(color, alpha * 0.62), rgba('#05101b', 0.8), 1.5);
        this.polygon([mid, b, center], rgba(pane.color, alpha * (0.25 + i * 0.13)), rgba('#05101b', 0.7), 1.5);
        this.line(a, b, rgba(pane.color, end ? 0.55 : 0.28 + fresh * 0.6), 0.85);
        if (G.distance(a, center) > 85) {
          const point = { x: lerp(a.x, center.x, 0.54), y: lerp(a.y, center.y, 0.54) };
          this.diamond(point.x, point.y, 2.2, rgba('#fbefd4', alpha * 0.5));
        }
      }
      if (fresh > 0) {
        c.save(); c.globalAlpha = Math.min(0.9, fresh * 1.6);
        for (const creature of pane.caught) this.creature(creature, 0, true);
        c.restore();
        c.save(); c.shadowColor = pane.color; c.shadowBlur = 15 * fresh;
        this.polygon(points, null, rgba('#fcffe7', fresh * 0.9), 1 + fresh * 2.2);
        c.restore();
      }
    }
    creature(e, time, glass = false) {
      const c = this.ctx, r = e.r;
      c.save(); c.translate(e.x, e.y);
      const bob = Math.sin(time * 3 + e.phase) * (e.kind === 'rain' ? 0.8 : 0);
      c.translate(0, bob);
      c.lineJoin = 'round';
      const ink = glass ? '#102535' : '#07111d';
      const pale = glass ? '#b7ffec' : '#80f0df';
      if (!glass) { c.shadowColor = e.kind === 'scissor' ? '#ef7e9e' : e.kind === 'needle' ? '#e9b467' : '#76a8db'; c.shadowBlur = e.kind === 'giant' ? 20 : 8; }
      if (e.kind === 'rain') {
        c.beginPath(); c.moveTo(0, -r * 1.55); c.bezierCurveTo(r * 0.3, -r * 0.5, r * 1.1, -r * 0.05, r * 0.9, r * 0.6); c.bezierCurveTo(r * 0.5, r * 1.3, -r * 0.7, r * 1.2, -r * 0.9, r * 0.5); c.bezierCurveTo(-r, -r * 0.15, -r * 0.3, -r * 0.7, 0, -r * 1.55);
        c.fillStyle = ink; c.fill(); c.strokeStyle = pale; c.lineWidth = 1.6; c.stroke();
        c.shadowBlur = 0;
        this.line({ x: -2.7, y: -1 }, { x: -1, y: -4 }, '#e8fff4', 1.3);
        this.circle(2.2, 3, 1, null, 0, pale);
      } else if (e.kind === 'scissor') {
        const target = e.target || { x: C.cx, y: C.cy };
        c.rotate(Math.atan2(target.y - e.y, target.x - e.x));
        const spread = 0.7 + Math.sin(time * 8) * 0.25;
        for (const sign of [-1, 1]) {
          this.circle(-6, sign * 6, 4.8, '#ef8ca7', 1.8, ink);
          this.polygon([{ x: -1, y: sign * 2 }, { x: 16, y: sign * 8 * spread }, { x: 6, y: -sign * 3 }], '#f3c4be', '#ef8ca7', 0.8);
        }
        this.circle(2, 0, 2, '#ffeecb', 0.8, '#bb567f');
      } else if (e.kind === 'needle') {
        c.rotate(Math.atan2(e.dy || 1, e.dx || 0));
        this.polygon([{ x: 20, y: 0 }, { x: -8, y: -5 }, { x: -4, y: 0 }, { x: -8, y: 5 }], ink, '#f6ba70', 1.6);
        this.line({ x: -1, y: 0 }, { x: 12, y: 0 }, '#fff0c9', 1.4);
        this.line({ x: -15, y: -3 }, { x: -10, y: 0 }, '#f6ba70', 1);
        this.line({ x: -15, y: 3 }, { x: -10, y: 0 }, '#f6ba70', 1);
      } else if (e.kind === 'giant') {
        this.circle(0, 0, 44, rgba('#b99ae9', 0.2), 1);
        c.beginPath(); c.moveTo(-32, 12); c.bezierCurveTo(-47, 8, -43, -12, -29, -16); c.bezierCurveTo(-31, -36, -6, -43, 5, -29); c.bezierCurveTo(22, -41, 42, -20, 32, -7); c.bezierCurveTo(47, -1, 41, 21, 26, 21); c.lineTo(8, 31); c.lineTo(-8, 23); c.bezierCurveTo(-22, 30, -33, 24, -32, 12);
        c.fillStyle = e.hitFlash > 0 ? '#3a335c' : '#172539'; c.fill(); c.strokeStyle = '#a7b7ed'; c.lineWidth = 2; c.stroke(); c.shadowBlur = 0;
        this.line({ x: -22, y: -6 }, { x: -7, y: -1 }, '#fce9b3', 3);
        this.line({ x: 9, y: -1 }, { x: 24, y: -8 }, '#fce9b3', 3);
        this.polygon([{ x: 0, y: 6 }, { x: -8, y: 25 }, { x: 4, y: 21 }, { x: -1, y: 41 }, { x: 17, y: 14 }, { x: 5, y: 17 }, { x: 10, y: 6 }], '#c5b7ee');
        for (let i = 0; i < 3; i++) this.diamond(-17 + i * 17, -53, 5, i < e.hp ? '#cfb6f0' : '#172235', '#a898c9');
        if (!glass) this.text(`TEMPEST · ${e.hp}/3`, 0, 59, 10, '#d6c9eb', { align: 'center', tracking: 1.2 });
      }
      c.restore();
    }
    telegraphs(s) {
      const c = this.ctx;
      c.save(); this.circle(C.cx, C.cy, C.radius, null, 0); c.clip();
      for (const e of s.enemies) {
        if (!e.telegraph) continue;
        const t = e.telegraph;
        c.save();
        c.globalAlpha = e.action === 'strike' ? 0.8 : 0.5 + Math.sin(s.time * 16) * 0.2;
        this.line({ x: t.x, y: t.y }, { x: t.endX, y: t.endY }, '#ef9c73', 13);
        c.globalAlpha *= 0.13;
        this.line({ x: t.x, y: t.y }, { x: t.endX, y: t.endY }, '#ffab76', 20);
        c.restore();
        c.save(); c.lineDashOffset = -s.time * 25;
        this.line({ x: t.x, y: t.y }, { x: t.endX, y: t.endY }, '#fbd0a0', 1.2, [5, 6]); c.restore();
        this.text('S Q U A L L', e.x + 14, e.y - 16, 9, '#f7caa4');
      }
      c.restore();
    }
    thread(s, aim) {
      const c = this.ctx, points = s.pins;
      if (points.length) {
        c.save(); c.shadowColor = '#d4f9ef'; c.shadowBlur = s.cinch ? 10 : 4;
        const edges = s.cinch ? 3 : points.length - 1;
        for (let i = 0; i < edges; i++) this.line(points[i], points[(i + 1) % points.length], '#f3f3d7', 1.65);
        c.restore();
        if (s.cinch) {
          const phase = Math.min(1, s.cinch.age / C.cinchTime);
          this.polygon(points, rgba('#bef6dc', phase * 0.08));
          for (let i = 0; i < 3; i++) {
            const a = points[i], b = points[(i + 1) % 3];
            this.circle(lerp(a.x, b.x, phase), lerp(a.y, b.y, phase), 3.6, null, 0, '#fff4ce');
          }
          this.text('C I N C H I N G', C.cx, C.cy + C.radius + 5, 10, '#e6efcb', { align: 'center' });
        } else {
          const preview = G.targetPin(s.player, aim || s.player);
          this.line(points[points.length - 1], preview, '#d5e6d1', 1, [3, 4]);
          if (points.length === 2) this.line(preview, points[0], '#86a5aa', 0.8, [2, 5]);
        }
      }
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        this.circle(p.x, p.y, 6.5, '#ecd9a3', 1.3, '#65543a');
        this.circle(p.x, p.y, 2.3, null, 0, '#fff3cf');
        this.line({ x: p.x - 2, y: p.y + 3 }, { x: p.x - 6, y: p.y + 12 }, '#bfa773', 1.7);
        this.text(String(i + 1), p.x + 10, p.y - 9, 10, '#f8eac2');
      }
    }
    shuttle(s, aim) {
      const c = this.ctx, p = s.player;
      for (const dot of p.trail) {
        const alpha = Math.max(0, 1 - dot.age / (dot.dash ? 0.65 : 0.18));
        this.diamond(dot.x, dot.y, dot.dash ? 5 * alpha : 2.5 * alpha, rgba(dot.dash ? '#8af5e0' : '#d0bd90', alpha * 0.5));
      }
      if (p.invulnerable > 0) this.circle(p.x, p.y, 14 + Math.sin(s.time * 12), rgba('#bdede4', 0.4), 0.9);
      c.save(); c.translate(p.x, p.y); c.rotate(p.angle);
      c.shadowColor = '#ffdea0'; c.shadowBlur = 12;
      this.polygon([{ x: 12, y: 0 }, { x: -2, y: -5.5 }, { x: -11, y: 0 }, { x: -2, y: 5.5 }], '#b48b4d', '#ffe9af', 1.4);
      this.polygon([{ x: 7, y: 0 }, { x: -2, y: -2 }, { x: -6, y: 0 }, { x: -2, y: 2 }], '#fff8d6');
      this.circle(-1, 0, 1.2, null, 0, '#61d4cc');
      c.restore();
      if (aim && !s.cinch) {
        const target = G.targetPin(p, aim);
        this.diamond(target.x, target.y, 4, null, '#8d9f9e');
        this.line({ x: target.x - 7, y: target.y }, { x: target.x - 5, y: target.y }, '#8d9f9e');
      }
    }
    effects(s) {
      const c = this.ctx;
      for (const effect of s.effects) {
        const life = 1 - effect.age / effect.life;
        if (effect.type === 'cut') {
          this.line({ x: effect.x - 14, y: effect.y - 16 }, { x: effect.x + 14, y: effect.y + 16 }, rgba('#ff99ad', life), 2);
          this.line({ x: effect.x + 14, y: effect.y - 16 }, { x: effect.x - 14, y: effect.y + 16 }, rgba('#ff99ad', life), 2);
        } else if (effect.type === 'empty') this.polygon(effect.points, null, rgba('#d47e8e', life), 1.5);
        else if (effect.type === 'capture' && effect.age < 0.65) {
          c.save(); c.shadowBlur = 14 * life; c.shadowColor = effect.color;
          this.polygon(effect.triangle, null, rgba('#fffbd5', Math.pow(life, 2)), 2 * life); c.restore();
        }
      }
      for (const part of s.particles) {
        c.save(); c.globalAlpha = 1 - part.age / part.life;
        this.diamond(part.x, part.y, part.size * 1.8, part.color); c.restore();
      }
      for (const pop of s.popups) {
        const a = Math.min(1, (pop.life - pop.age) * 3), y = pop.y - 35 - pop.age * 20;
        c.save(); c.globalAlpha = a;
        c.font = '600 17px Arial';
        const width = c.measureText(pop.label).width + 30;
        c.fillStyle = '#0a1925'; c.fillRect(pop.x - width / 2, y - 22, width, 33);
        this.line({ x: pop.x - width / 2, y: y + 11 }, { x: pop.x + width / 2, y: y + 11 }, pop.color, 1);
        this.text(pop.label, pop.x, y, 17, '#fcf3d8', { align: 'center', weight: '600' });
        if (pop.points) this.text(`+${pop.points.toLocaleString('en-US')}`, pop.x, y + 35, 23, pop.color, { align: 'center', serif: true });
        c.restore();
      }
    }
    hud(s) {
      const c = this.ctx;
      c.fillStyle = '#080e1d'; c.fillRect(0, 0, C.width, 73);
      this.line({ x: 54, y: 73 }, { x: 1226, y: 73 }, '#27333d');
      this.text('LIVES', 55, 26, 10, C.muted, { tracking: 2.2 });
      for (let i = 0; i < 3; i++) this.diamond(62 + i * 25, 48, 8.2, i < s.lives ? '#e9d7aa' : '#111c2b', i < s.lives ? '#ffe8b2' : '#43515c');
      this.text(`${s.lives} / 3`, 146, 52, 13, s.lives === 1 ? '#f1a091' : '#8294a4');
      this.text('SCORE', 640, 23, 10, '#bca477', { align: 'center', tracking: 3.2 });
      this.text(score(s.score), 640, 58, 32, '#fff0cf', { align: 'center', weight: '500', tracking: 3.7 });
      this.text('WAVE', 1168, 26, 10, C.muted, { tracking: 2.2 });
      this.text(String(s.wave).padStart(2, '0'), 1225, 59, 31, '#f6ebd3', { align: 'right', serif: true });
    }
    leftPanel(s, screen, shot) {
      if (screen === 'over') return this.ending(s);
      const isTitle = screen === 'title';
      this.text('A NOCTURNE IN GLASS', 55, 118, 10, C.brass, { tracking: 3 });
      this.text('THUNDER', 50, 183, 56, '#f6ebd3', { serif: true, tracking: 1.7 });
      this.text('LOOM', 52, 240, 56, '#f6ebd3', { serif: true, tracking: 3.2 });
      this.line({ x: 55, y: 261 }, { x: 93, y: 261 }, C.brass, 1);
      this.text('weave the living storm', 107, 268, 20, '#b7c6c6', { serif: true, italic: true });
      if (isTitle) {
        this.text('Three pins. One moment of courage.', 55, 310, 14, '#a2b2bf');
        this.text('Leave a little light behind.', 55, 333, 14, '#a2b2bf');
        this.button('ENTER TO BEGIN', 55, 360, 306, 43);
      } else if (shot === 'start') {
        this.text('THREE PINS. CATCH THE STORM.', 55, 314, 12, '#eddfba', { tracking: 1.1 });
        this.guide(55, 352, '01', 'PLACE', 'Click a pin near your shuttle.');
        this.guide(55, 391, '03', 'CINCH', 'Close the shape. Claim the storm.');
      } else if (shot === 'danger' || s.wave % 4 === 0) {
        this.text('THE TEMPEST HAS ARRIVED', 55, 311, 12, '#d6b5e9', { tracking: 1.5 });
        this.text('Three triangles to bind a giant.', 55, 337, 14, '#a5b5c5');
        this.text('Scissors are hunting your thread.', 55, 361, 14, '#e49bb1');
        this.text('Dash through the marked squall.', 55, 395, 13, '#c9cebc');
      } else {
        this.guide(55, 311, '01', 'PLACE', 'Drop three brass pins.');
        this.guide(55, 354, '02', 'ENCLOSE', 'Catch more in a single triangle.');
        this.guide(55, 397, '03', 'BECOME GLASS', 'Keep your thread. Grow your combo.');
      }
    }
    guide(x, y, number, label, sub) {
      this.text(number, x, y, 11, C.brass, { tracking: 1 });
      this.text(label, x + 32, y, 11, '#d6dfd7', { tracking: 1.7 });
      this.text(sub, x + 32, y + 17, 12, '#7e93a4');
    }
    button(label, x, y, width, height) {
      const c = this.ctx;
      c.fillStyle = '#1a252b'; c.fillRect(x, y, width, height);
      c.strokeStyle = '#a99265'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, width, height);
      this.text(label, x + 18, y + 27, 12, '#f6e3b6', { tracking: 1.8 });
      this.text('↵', x + width - 20, y + 29, 23, '#cdb887', { align: 'right' });
    }
    rightPanel(s, screen) {
      const x = 1054, c = this.ctx;
      if (screen === 'over') {
        this.text('YOUR STORM, REMEMBERED', x - 22, 130, 10, C.brass, { tracking: 1 });
        this.text(String(s.panes.length).padStart(2, '0'), x, 196, 56, '#e7d8b7', { serif: true });
        this.text('PIECES OF LIGHT', x, 222, 10, '#92a6b1', { tracking: 1.3 });
        this.line({ x, y: 249 }, { x: 1225, y: 249 }, '#38424a');
        this.text('No two storms', x, 290, 18, '#aebfbe', { serif: true, italic: true });
        this.text('leave the same glass.', x, 315, 18, '#aebfbe', { serif: true, italic: true });
        this.text('REWEAVE / RENEW / RETURN', x - 8, 397, 9, '#7e92a4', { tracking: 1 });
        return;
      }
      this.text('CHAIN MULTIPLIER', x, 126, 10, '#95a9b5', { tracking: 1.6 });
      this.text(`×${Math.max(1, s.combo)}`, x - 4, 199, 66, s.combo >= 5 ? '#95ebcf' : '#f0deb9', { serif: true });
      for (let i = 0; i < 8; i++) { c.fillStyle = i < s.combo ? '#b5d5bc' : '#233441'; c.fillRect(x + i * 21, 219, 14, 3); }
      this.text(s.combo >= 8 ? 'THE LOOM IS SINGING' : s.combo >= 3 ? 'KEEP THE THREAD ALIVE' : 'EVERY CATCH ADDS A NOTE', x, 245, 9, '#98b8ae', { tracking: 0.6 });
      this.line({ x, y: 268 }, { x: 1225, y: 268 }, '#303e47');
      const ready = Math.max(0, 1 - s.player.cooldown / C.dashCooldown);
      this.text('SPACE / DASH', x, 295, 10, '#e0cfa9', { tracking: 1.3 });
      this.text(ready === 1 ? 'READY' : 'WEAVING', 1224, 295, 9, ready === 1 ? '#8bd7c7' : '#9dafa8', { align: 'right' });
      c.fillStyle = '#27383f'; c.fillRect(x, 309, 169, 3);
      c.fillStyle = ready === 1 ? '#c8b17e' : '#66998e'; c.fillRect(x, 309, 169 * ready, 3);
      this.text(s.cinch ? 'THREAD IS TIGHTENING' : 'YOUR CURRENT STITCH', x, 350, 9, '#95a9b5', { tracking: 1.1 });
      for (let i = 0; i < 3; i++) {
        this.diamond(x + 6 + i * 39, 373, 6, i < s.pins.length ? '#e8d49b' : '#152633', '#7b806e');
        if (i < 2) this.line({ x: x + 14 + i * 39, y: 373 }, { x: x + 36 + i * 39, y: 373 }, i < s.pins.length - 1 ? '#e8e7d0' : '#3e5057');
      }
      this.text(s.wave % 4 === 0 ? 'TEMPEST / THREE SEALS' : `FORMATION / ${String(s.batch + 1).padStart(2, '0')}`, x, 414, 9, s.wave % 4 === 0 ? '#d4b3e6' : '#7f97a6', { tracking: 1.2 });
    }
    ending(s) {
      this.text('THE LAST THREAD BREAKS', 55, 113, 10, '#b79875', { tracking: 2.8 });
      this.text('THE STORM', 51, 166, 43, '#f3e6d0', { serif: true, tracking: 0.7 });
      this.text('UNRAVELS', 51, 212, 43, '#f3e6d0', { serif: true, tracking: 1.7 });
      this.text('FINAL SCORE', 55, 249, 10, C.brass, { tracking: 2.5 });
      this.text(score(s.score), 50, 304, 53, '#fff0ce', { tracking: 2.4 });
      this.text('WAVE REACHED', 55, 336, 9, '#91a2af', { tracking: 1.5 });
      this.text(String(s.wave).padStart(2, '0'), 55, 366, 25, '#e0d7be', { serif: true });
      this.text('BEST COMBO', 231, 336, 9, '#91a2af', { tracking: 1.5 });
      this.text(`×${s.bestCombo}`, 231, 366, 25, '#96dec6', { serif: true });
      this.button('ENTER TO REWEAVE', 55, 390, 306, 40);
    }
    footer(s, muted) {
      const c = this.ctx;
      c.fillStyle = '#080e1d'; c.fillRect(0, 448, C.width, 32);
      this.line({ x: 54, y: 448 }, { x: 1226, y: 448 }, '#27333d');
      this.text('WASD  MOVE', 55, 469, 10, '#9eacb5', { tracking: 0.4 });
      this.text('LMB  PIN', 204, 469, 10, '#c9b995', { tracking: 0.4 });
      this.text('RMB  RETRACT', 337, 469, 10, '#9eacb5', { tracking: 0.4 });
      this.text('SPACE  DASH', 513, 469, 10, '#9eacb5', { tracking: 0.4 });
      this.text('P / ESC  PAUSE', 682, 469, 10, '#9eacb5', { tracking: 0.4 });
      this.text('R  RESTART', 871, 469, 10, '#9eacb5', { tracking: 0.4 });
      this.text(muted ? 'M  SOUND OFF' : 'M  SOUND ON', 1226, 469, 10, '#a1b7ad', { align: 'right', tracking: 0.4 });
    }
    render(s, options = {}) {
      this.resize();
      const c = this.ctx, screen = options.screen || s.mode;
      c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
      this.background(s);
      c.save();
      if (s.shake && !options.shot) c.translate(Math.sin(s.time * 77) * s.shake * 0.3, Math.cos(s.time * 63) * s.shake * 0.2);
      this.loom(s, screen === 'over');
      if (screen !== 'over') {
        this.telegraphs(s);
        this.thread(s, options.aim);
        for (const e of s.enemies) this.creature(e, s.time);
        this.shuttle(s, options.aim);
        this.effects(s);
      }
      c.restore();
      this.leftPanel(s, screen, options.shot);
      this.rightPanel(s, screen);
      if (screen !== 'over' && screen !== 'title') {
        const message = s.noticeTime > 0 ? s.notice : s.waveBanner > 0 ? `WAVE ${String(s.wave).padStart(2, '0')}  /  ${s.wave % 4 === 0 ? 'THE TEMPEST' : ['GATHERING RAIN', 'NEEDLE SQUALL', 'SCISSOR WEATHER'][(s.wave - 1) % 3]}` : '';
        if (message) this.text(message, C.cx, 98, 10, '#d3c9b1', { align: 'center', tracking: 1.1 });
      }
      this.hud(s);
      this.footer(s, options.muted);
      if (options.paused) {
        c.fillStyle = 'rgba(5,12,22,.83)'; c.fillRect(420, 135, 599, 230);
        this.text('THE STORM HOLDS ITS BREATH', 720, 209, 12, '#b7bca8', { align: 'center', tracking: 2 });
        this.text('PAUSED', 720, 265, 40, '#f1e6c9', { align: 'center', serif: true });
        this.text('P / ESC TO RETURN', 720, 307, 12, '#9fbab6', { align: 'center', tracking: 2 });
      }
    }
  }
  T.Renderer = Renderer;
})(globalThis.Thunderloom);
