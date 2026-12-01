/* Thunderloom's simulation has no DOM dependency. Stills and interactive play use this class. */
'use strict';
((T) => {
  const { C, G } = T;
  const VALUES = { rain: 25, needle: 75, scissor: 100, giant: 500 };
  const emptyInput = () => ({ x: 0, y: 0, aim: { x: C.cx, y: C.cy }, dash: false, pin: false, retract: false });

  class World {
    constructor(options = {}) {
      this.options = options;
      this.seed = T.seedFrom(options.seed);
      this.reset();
    }
    reset() {
      this.rng = T.random(this.seed);
      this.state = {
        time: 0, mode: 'play', score: 0, lives: 3, wave: 1, combo: 0, bestCombo: 0,
        caught: 0, triangles: 0, nextId: 1, waveTime: 0, waveDelay: 0, waveBanner: 2.5,
        player: { x: C.cx, y: C.cy + 145, angle: -Math.PI / 2, invulnerable: 0.9, cooldown: 0, dashTime: 0, dx: 0, dy: -1, trail: [] },
        pins: [], cinch: null, enemies: [], panes: [], effects: [], particles: [], popups: [],
        events: [], notice: '', noticeTime: 0, shake: 0, flash: 0, batch: 0, batches: [],
        totalCuts: 0, totalDamage: 0, lastCapture: null, lastPinTime: -10,
      };
      this.loadWave();
      return this.state;
    }
    event(type, detail = {}) {
      if (!this.options.silent) {
        this.state.events.push({ type, ...detail });
        if (this.state.events.length > 64) this.state.events.shift();
      }
    }
    notice(text, duration = 1.7) {
      this.state.notice = text;
      this.state.noticeTime = duration;
    }
    planWave(wave) {
      if (this.options.waves?.[wave - 1]) return this.options.waves[wave - 1];
      const batches = [];
      const count = Math.min(25, 6 + wave * 2);
      if (wave % 4 === 0) {
        batches.push({ rain: Math.min(10, wave + 2), needle: Math.floor(wave / 4), scissor: 1, giant: 1 });
      } else {
        for (let i = 0; i < 2 + Math.floor(wave / 5); i++) {
          batches.push({ rain: count, needle: wave >= 2 ? Math.min(4, 1 + Math.floor(wave / 4)) : 0, scissor: wave >= 3 ? Math.min(3, 1 + Math.floor(wave / 6)) : 0, formation: (wave + i) % 4 });
        }
      }
      return batches;
    }
    loadWave() {
      const s = this.state;
      s.waveTime = 0;
      s.waveBanner = 2.4;
      s.batch = 0;
      s.batches = this.planWave(s.wave);
      s.waveDelay = 0;
      this.spawnBatch(s.batches[0]);
      this.event('wave', { wave: s.wave });
    }
    spawnBatch(definition) {
      if (!definition) return;
      const s = this.state, rand = this.rng;
      const center = definition.center || { x: C.cx, y: C.cy - 12 };
      const kinds = definition.members || Object.entries(definition).flatMap(([kind, count]) =>
        VALUES[kind] ? Array.from({ length: count }, () => kind) : []);
      for (let i = 0; i < kinds.length; i++) {
        const kind = kinds[i], a = i * 2.39996 + rand() * 0.5;
        const r = definition.spread ?? (kind === 'scissor' ? 130 : kind === 'needle' ? 115 : kind === 'giant' ? 0 : 24 + rand() * 36);
        let home = { x: center.x, y: center.y };
        if (definition.formation === 1 && kind === 'rain') home.x += i % 2 ? 52 : -52;
        if (definition.formation === 2 && kind === 'rain') home.y += (i % 3 - 1) * 38;
        const pos = G.clamp({ x: home.x + Math.cos(a) * r, y: home.y + Math.sin(a) * r }, 38);
        const enemy = {
          id: s.nextId++, kind, x: pos.x, y: pos.y, home,
          phase: rand() * Math.PI * 2, orbit: kind === 'rain' ? Math.max(8, r) : 0,
          r: kind === 'giant' ? 31 : kind === 'scissor' ? 12 : kind === 'needle' ? 10 : 7,
          hp: kind === 'giant' ? 3 : 1, age: 0, cool: kind === 'needle' ? (definition.openingDelay ?? 1.1 + rand() * 1.4) : 0,
          action: 'drift', timer: 0, dx: 0, dy: 1, telegraph: null, hitFlash: 0,
          color: C.colors[(i + s.wave) % C.colors.length],
        };
        s.enemies.push(enemy);
      }
    }
    placePin(aim) {
      const s = this.state;
      if (s.mode !== 'play' || s.cinch || s.time - s.lastPinTime < 0.12) return false;
      const point = G.targetPin(s.player, aim);
      if (s.pins.some((p) => G.distance(p, point) < C.pinSpacing)) {
        this.notice('GIVE THE THREAD SOME ROOM', 1);
        return false;
      }
      const prospective = [...s.pins, point];
      if (prospective.length === 3 && G.area(prospective) < C.minArea) {
        this.notice('OPEN THE TRIANGLE WIDER', 1.2);
        this.event('deny');
        return false;
      }
      s.pins.push({ ...point, born: s.time });
      s.lastPinTime = s.time;
      this.event('pin', { note: s.pins.length });
      if (s.pins.length === 3) {
        s.cinch = { points: s.pins.map((p) => ({ ...p })), age: 0, duration: C.cinchTime };
        this.event('cinch');
      }
      return true;
    }
    retract() {
      const s = this.state;
      if (s.cinch || !s.pins.length) return false;
      s.pins.pop();
      this.event('retract');
      return true;
    }
    cut(edgePoint) {
      const s = this.state;
      if (!s.pins.length) return;
      s.effects.push({ type: 'cut', x: edgePoint.x, y: edgePoint.y, age: 0, life: 0.6 });
      s.pins = [];
      s.cinch = null;
      s.combo = 0;
      s.totalCuts++;
      s.shake = Math.max(s.shake, 3);
      this.notice('THREAD CUT · COMBO LOST');
      this.event('cut');
    }
    closeTriangle() {
      const s = this.state, points = s.cinch.points;
      const caught = s.enemies.filter((enemy) => G.inside(enemy, points));
      const centroid = { x: (points[0].x + points[1].x + points[2].x) / 3, y: (points[0].y + points[1].y + points[2].y) / 3 };
      s.pins = [];
      s.cinch = null;
      s.triangles++;
      if (!caught.length) {
        s.combo = 0;
        s.effects.push({ type: 'empty', points, age: 0, life: 0.55 });
        this.notice('EMPTY STITCH · COMBO LOST');
        this.event('empty');
        return;
      }
      s.combo = Math.min(C.maxCombo, s.combo + 1);
      s.bestCombo = Math.max(s.bestCombo, s.combo);
      let base = 0, sealed = null;
      const silhouettes = caught.map((e) => ({ kind: e.kind, x: e.x, y: e.y, r: e.r, phase: e.phase }));
      for (const e of caught) {
        e.hp--;
        if (e.hp === 0) { base += VALUES[e.kind]; s.caught++; }
        else { e.hitFlash = 0.9; sealed = e.hp; }
      }
      const pointsWon = base * caught.length * s.combo;
      s.score += pointsWon;
      s.enemies = s.enemies.filter((e) => e.hp > 0);
      const color = C.colors[(s.triangles - 1) % C.colors.length];
      const pane = { points, centroid, color, born: s.time, age: 0, caught: silhouettes, variant: this.rng(), combo: s.combo };
      s.panes.push(pane);
      if (s.panes.length > 72) s.panes.shift();
      const label = sealed !== null && base === 0 ? `STORM SEALED · ${sealed} TO GO` : `${caught.length} CAUGHT · ×${s.combo} COMBO`;
      const record = { count: caught.length, combo: s.combo, points: pointsWon, label, centroid, triangle: points, sealed };
      s.lastCapture = record;
      s.effects.push({ type: 'capture', ...record, color, age: 0, life: 1.2 });
      s.popups.push({ x: centroid.x, y: centroid.y - 5, label, points: pointsWon, age: 0, life: 1.5, color });
      s.flash = 0.23;
      s.shake = Math.min(4, caught.length * 0.35);
      this.particles(centroid, color, Math.min(32, 7 + caught.length * 2));
      this.event('capture', { count: caught.length, combo: s.combo, sealed });
      if (sealed !== null) this.notice(`GIANT STORM · ${sealed} SEAL${sealed === 1 ? '' : 'S'} REMAIN`, 2);
    }
    particles(center, color, count) {
      const s = this.state;
      for (let i = 0; i < count; i++) {
        const a = this.rng() * Math.PI * 2, speed = 20 + this.rng() * 100;
        s.particles.push({ x: center.x, y: center.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, color, age: 0, life: 0.4 + this.rng() * 0.6, size: 1 + this.rng() * 3 });
      }
    }
    hurt() {
      const s = this.state, p = s.player;
      if (p.invulnerable > 0 || p.dashTime > 0 || s.mode !== 'play') return false;
      s.lives--;
      s.totalDamage++;
      p.invulnerable = C.respawnShield;
      s.shake = 7;
      s.flash = 0.3;
      this.particles(p, '#ef8c91', 14);
      this.event('hurt');
      this.notice(s.lives === 1 ? 'LAST THREAD · MAKE IT COUNT' : 'SHUTTLE STRUCK · KEEP WEAVING', 2);
      if (s.lives === 0) {
        s.mode = 'over';
        s.pins = [];
        s.cinch = null;
        this.event('over');
      }
      return true;
    }
    moveEnemy(e, dt) {
      const s = this.state, p = s.player;
      e.age += dt;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.cool -= dt;
      if (e.kind === 'rain') {
        const a = e.phase + s.waveTime * 0.3;
        const target = { x: e.home.x + Math.cos(a) * e.orbit, y: e.home.y + Math.sin(a * 1.17) * e.orbit * 0.68 };
        this.seek(e, target, 16 + s.wave * 0.9, dt);
        // Soft flock separation keeps a rich catch readable as individual drops.
        // It does not change collision or the point-in-triangle capture boundary.
        for (const other of s.enemies) {
          if (other === e || other.kind !== 'rain') continue;
          const dx = e.x - other.x, dy = e.y - other.y, distance = Math.hypot(dx, dy);
          if (distance > 0.001 && distance < 19) {
            const push = (19 - distance) * 4 * dt;
            e.x += dx / distance * push; e.y += dy / distance * push;
          }
        }
      } else if (e.kind === 'giant') {
        this.seek(e, { x: e.home.x + Math.sin(e.age * 0.24) * 18, y: e.home.y + Math.cos(e.age * 0.32) * 13 }, 13, dt);
      } else if (e.kind === 'needle') {
        if (e.action === 'drift' && e.cool <= 0) {
          const d = G.distance(e, p) || 1;
          e.dx = (p.x - e.x) / d; e.dy = (p.y - e.y) / d;
          e.action = 'warn'; e.timer = 0.95;
          e.telegraph = { x: e.x, y: e.y, endX: e.x + e.dx * 420, endY: e.y + e.dy * 420 };
          this.event('thunder');
        }
        if (e.action === 'warn') {
          e.timer -= dt;
          if (e.timer <= 0) { e.action = 'strike'; e.timer = 0.65; this.event('needle'); }
        } else if (e.action === 'strike') {
          e.x += e.dx * (255 + s.wave * 5) * dt;
          e.y += e.dy * (255 + s.wave * 5) * dt;
          e.timer -= dt;
          if (e.timer <= 0 || G.distance(e, { x: C.cx, y: C.cy }) > C.radius - 15) {
            const bounded = G.clamp(e, 16); e.x = bounded.x; e.y = bounded.y;
            e.action = 'drift'; e.cool = 2.8; e.telegraph = null;
          }
        } else this.seek(e, e.home, 15, dt);
      } else if (e.kind === 'scissor') {
        let closest = null, best = Infinity;
        if (s.pins.length > 1 && e.cool <= 0) {
          const edges = s.cinch ? 3 : s.pins.length - 1;
          for (let i = 0; i < edges; i++) {
            const q = G.nearest(e, s.pins[i], s.pins[(i + 1) % s.pins.length]), d = G.distance(e, q);
            if (d < best) { best = d; closest = q; }
          }
        }
        if (closest) {
          e.target = closest;
          this.seek(e, closest, 32 + Math.min(20, s.wave * 1.5), dt);
          if (G.distance(e, closest) < e.r + 1.5) { this.cut(closest); e.cool = 1.5; e.target = null; }
        } else {
          e.target = null;
          this.seek(e, p, 18 + Math.min(18, s.wave), dt);
        }
      }
    }
    seek(e, target, speed, dt) {
      const d = G.distance(e, target);
      if (d > 0.2) {
        const move = Math.min(speed * dt, d);
        e.x += (target.x - e.x) / d * move;
        e.y += (target.y - e.y) / d * move;
      }
    }
    step(dt, input = emptyInput()) {
      const s = this.state;
      if (s.mode !== 'play') return;
      s.time += dt;
      s.waveTime += dt;
      s.waveBanner = Math.max(0, s.waveBanner - dt);
      s.noticeTime = Math.max(0, s.noticeTime - dt);
      s.shake = Math.max(0, s.shake - dt * 16);
      s.flash = Math.max(0, s.flash - dt);
      const p = s.player;
      p.invulnerable = Math.max(0, p.invulnerable - dt);
      p.cooldown = Math.max(0, p.cooldown - dt);
      const aim = input.aim || { x: p.x + p.dx * 20, y: p.y + p.dy * 20 };
      p.angle = Math.atan2(aim.y - p.y, aim.x - p.x);
      let dx = input.x || 0, dy = input.y || 0;
      const length = Math.hypot(dx, dy);
      if (length > 1) { dx /= length; dy /= length; }
      if (input.dash && p.cooldown <= 0) {
        const d = Math.hypot(dx, dy);
        p.dx = d ? dx / d : Math.cos(p.angle);
        p.dy = d ? dy / d : Math.sin(p.angle);
        p.dashTime = C.dashDuration;
        p.cooldown = C.dashCooldown;
        p.invulnerable = Math.max(p.invulnerable, C.dashDuration + 0.04);
        this.event('dash');
      }
      if (p.dashTime > 0) {
        dx = p.dx * C.dashSpeed / C.speed;
        dy = p.dy * C.dashSpeed / C.speed;
        p.dashTime = Math.max(0, p.dashTime - dt);
      }
      const pos = G.clamp({ x: p.x + dx * C.speed * dt, y: p.y + dy * C.speed * dt }, 9);
      if (dx || dy) {
        if (p.dashTime > 0 || Math.floor(s.time * 40) !== Math.floor((s.time - dt) * 40)) p.trail.push({ x: p.x, y: p.y, age: 0, dash: p.dashTime > 0 });
      }
      p.x = pos.x; p.y = pos.y;
      for (const dot of p.trail) dot.age += dt;
      p.trail = p.trail.filter((dot) => dot.age < (dot.dash ? 0.65 : 0.18));
      if (input.retract) this.retract();
      if (input.pin) this.placePin(aim);
      for (const enemy of s.enemies) this.moveEnemy(enemy, dt);
      if (s.cinch) {
        s.cinch.age += dt;
        if (s.cinch.age + 1e-9 >= s.cinch.duration) this.closeTriangle();
      }
      for (const enemy of s.enemies) {
        if (G.distance(enemy, p) < enemy.r + 6) { this.hurt(); break; }
      }
      for (const pane of s.panes) pane.age += dt;
      for (const effect of s.effects) effect.age += dt;
      s.effects = s.effects.filter((effect) => effect.age < effect.life);
      for (const pop of s.popups) pop.age += dt;
      s.popups = s.popups.filter((pop) => pop.age < pop.life);
      for (const part of s.particles) { part.age += dt; part.x += part.vx * dt; part.y += part.vy * dt; part.vx *= Math.exp(-2 * dt); part.vy *= Math.exp(-2 * dt); }
      s.particles = s.particles.filter((part) => part.age < part.life);
      if (!s.enemies.length && !s.cinch && s.mode === 'play') {
        s.waveDelay += dt;
        if (s.waveDelay >= 1.1) {
          s.waveDelay = 0;
          s.batch++;
          if (s.batch < s.batches.length) this.spawnBatch(s.batches[s.batch]);
          else { s.wave++; this.loadWave(); }
        }
      } else s.waveDelay = 0;
    }
  }
  T.World = World;
  T.emptyInput = emptyInput;
  T.VALUES = VALUES;
})(globalThis.Thunderloom);
