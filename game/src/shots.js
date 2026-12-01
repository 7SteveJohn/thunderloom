/* Deterministic rehearsals, never painted-on HUD values.
 * Each starts a fresh World, supplies an authored formation schedule, moves the
 * real shuttle, clicks real pins, waits for capture, and freezes the resulting
 * frame. No score, life, combo, boss-health or wave field is assigned here.
 */
'use strict';
((T) => {
  const { C, G } = T;
  const TAU = Math.PI * 2;
  const rain = (count) => ({ rain: count, spread: 17 });
  const controls = (x = 0, y = 0, aim = { x: C.cx, y: C.cy }, extra = {}) => ({ x, y, aim, ...extra });
  function tick(world, input = controls(), count = 1) {
    for (let i = 0; i < count; i++) world.step(C.step, input);
  }
  function wait(world, seconds) { tick(world, controls(), Math.ceil(seconds / C.step)); }
  function walkTo(world, target, limit = 1600) {
    for (let i = 0; i < limit; i++) {
      const p = world.state.player, d = G.distance(p, target);
      if (d < 1.6) return;
      tick(world, controls((target.x - p.x) / d, (target.y - p.y) / d, target));
      if (world.state.mode !== 'play') throw new Error('Rehearsal shuttle lost before its cue.');
    }
    throw new Error('Rehearsal could not reach a waypoint.');
  }
  const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  function orbitTo(world, angle) {
    const p = world.state.player, radius = C.radius - 13;
    const initial = Math.atan2(p.y - C.cy, p.x - C.cx);
    walkTo(world, { x: C.cx + Math.cos(initial) * radius, y: C.cy + Math.sin(initial) * radius });
    for (let i = 0; i < 2000; i++) {
      const a = Math.atan2(p.y - C.cy, p.x - C.cx), difference = angleDelta(a, angle);
      if (Math.abs(difference) < 0.007) break;
      const next = a + Math.sign(difference) * Math.min(0.1, Math.abs(difference));
      const target = { x: C.cx + Math.cos(next) * radius, y: C.cy + Math.sin(next) * radius };
      const d = G.distance(p, target);
      tick(world, controls((target.x - p.x) / d, (target.y - p.y) / d, target));
      if (world.state.mode !== 'play') throw new Error('Rehearsal hit a threat on its outer route.');
    }
    walkTo(world, { x: C.cx + Math.cos(angle) * radius, y: C.cy + Math.sin(angle) * radius });
  }
  function clickAt(world, point) { tick(world, controls(0, 0, point, { pin: true })); }
  function triangle(world, angle, radius = 153, close = true) {
    const vertices = Array.from({ length: 3 }, (_, i) => ({ x: C.cx + Math.cos(angle + TAU * i / 3) * radius, y: C.cy + Math.sin(angle + TAU * i / 3) * radius }));
    for (let i = 0; i < (close ? 3 : 2); i++) {
      orbitTo(world, angle + TAU * i / 3);
      clickAt(world, vertices[i]);
      if (world.state.pins.length !== i + 1) throw new Error(`Rehearsal stitch was cut at pin ${i + 1}.`);
    }
    if (close) {
      wait(world, C.cinchTime);
      if (world.state.cinch || !world.state.lastCapture) throw new Error('Rehearsal triangle did not capture.');
    }
    world.shotAim = vertices[2];
    return vertices;
  }
  function nextEncounter(world) {
    const s = world.state;
    for (let i = 0; !s.enemies.length && i < 200; i++) tick(world);
    if (!s.enemies.length) throw new Error('Missing rehearsal formation.');
  }
  function loseOneLife(world) {
    const s = world.state, before = s.lives;
    for (let i = 0; i < 2000 && s.lives === before; i++) {
      const target = s.enemies.find((e) => e.kind === 'rain') || s.enemies[0];
      if (!target) throw new Error('No threat for the contact rehearsal.');
      const p = s.player, d = G.distance(p, target) || 1;
      tick(world, controls((target.x - p.x) / d, (target.y - p.y) / d, target));
    }
    if (s.lives !== before - 1) throw new Error('Contact did not cost exactly one life.');
  }
  function firstLight(seed, name) {
    const waves = [[
      { members: ['rain', 'needle'], spread: 12, openingDelay: 30 },
      { members: ['rain', 'needle', 'needle'], spread: 14, openingDelay: 30 },
      rain(5), rain(3), rain(4), rain(8), rain(2),
    ]];
    const world = new T.World({ seed, waves, silent: true });
    triangle(world, -2.75, 146); nextEncounter(world);
    triangle(world, -0.62, 158); nextEncounter(world);
    if (name === 'start') {
      const vertices = triangle(world, -1.98, 157, false);
      orbitTo(world, -1.98 + TAU * 2 / 3 - 0.16);
      world.shotAim = vertices[2];
      if (world.state.score !== 1250 || world.state.lives !== 3 || world.state.panes.length !== 2) throw new Error('Opening rehearsal changed its score or lives.');
      return world;
    }
    triangle(world, -2.4, 144); nextEncounter(world);
    triangle(world, -0.8, 161); nextEncounter(world);
    triangle(world, -2.9, 151); nextEncounter(world);
    triangle(world, -Math.PI / 2, 167);
    wait(world, 0.09);
    if (world.state.lastCapture.count !== 8 || world.state.combo !== 6) throw new Error('Payoff rehearsal did not catch eight at combo six.');
    return world;
  }
  function campaign(seed, danger) {
    const waves = [
      [rain(3), rain(3)], [rain(2), rain(3)], [rain(3), rain(3)],
      [{ giant: 1 }], [rain(5), rain(5)], [rain(5), rain(5)], [rain(5), rain(5)],
      danger ? [{ giant: 1, scissor: 1, needle: 1 }] : [{ giant: 1 }],
      [rain(4), rain(4), rain(1)],
    ];
    const world = new T.World({ seed, waves, silent: true });
    let stitches = 0;
    while (world.state.wave < 8) {
      const s = world.state;
      if (s.batch === 0 && (s.wave === 1 || s.wave === 2)) loseOneLife(world);
      const wave = s.wave, batch = s.batch;
      const hits = s.enemies.some((e) => e.kind === 'giant') ? 3 : 1;
      for (let i = 0; i < hits; i++) {
        triangle(world, -2.9 + stitches * 0.81, 144 + stitches % 4 * 6);
        stitches++;
      }
      nextEncounter(world);
      if (s.wave === wave && s.batch === batch) throw new Error('Rehearsal formation failed to advance.');
    }
    return { world, stitches };
  }
  function dangerScene(seed) {
    const { world } = campaign(seed, true);
    // Keep one pin while orbiting. Commit the second only when the real
    // cutter is 32–65 units from that proposed edge during a needle warning.
    // This makes the urgent composition reproducible without moving enemies.
    const startAngle = 2.35;
    orbitTo(world, startAngle);
    clickAt(world, { x: C.cx + Math.cos(startAngle) * 157, y: C.cy + Math.sin(startAngle) * 157 });
    const s = world.state;
    let aligned = false;
    for (let i = 0; i < 6000; i++) {
      const p = s.player;
      const needle = s.enemies.find((e) => e.kind === 'needle');
      const cutter = s.enemies.find((e) => e.kind === 'scissor');
      const proposed = G.targetPin(p, { x: C.cx, y: C.cy });
      const d = G.distance(cutter, G.nearest(cutter, s.pins[0], proposed));
      if (needle.action === 'warn' && needle.timer > 0.15 && d > 32 && d < 65 && G.distance(s.pins[0], proposed) > 55) {
        clickAt(world, { x: C.cx, y: C.cy });
        aligned = true;
        break;
      }
      const a = Math.atan2(p.y - C.cy, p.x - C.cx) + 0.13;
      const target = { x: C.cx + Math.cos(a) * (C.radius - 12), y: C.cy + Math.sin(a) * (C.radius - 12) };
      const distance = G.distance(p, target) || 1;
      tick(world, controls((target.x - p.x) / distance, (target.y - p.y) / distance, target));
      if (s.mode !== 'play') break;
    }
    if (!aligned || s.lives !== 1 || s.wave !== 8 || s.pins.length !== 2) throw new Error('Danger rehearsal did not align its warning.');
    const p = s.player, a = Math.atan2(p.y - C.cy, p.x - C.cx);
    const escape = { x: -Math.sin(a), y: Math.cos(a) };
    tick(world, controls(escape.x, escape.y, { x: p.x + escape.x * 100, y: p.y + escape.y * 100 }, { dash: true }));
    tick(world, controls(), 8);
    world.shotAim = { x: C.cx - 70, y: C.cy + 140 };
    return world;
  }
  function finalScene(seed) {
    const { world, stitches: previous } = campaign(seed, false);
    let stitches = previous;
    for (let i = 0; i < 3; i++) triangle(world, -2.9 + stitches++ * 0.81, 153);
    nextEncounter(world);
    for (let i = 0; i < 2; i++) { triangle(world, -2.9 + stitches++ * 0.81, 156); nextEncounter(world); }
    loseOneLife(world);
    const s = world.state;
    if (s.mode !== 'over' || s.score !== 48750 || s.wave !== 9 || s.bestCombo !== 8) throw new Error(`Final rehearsal changed: ${s.score}, wave ${s.wave}, combo ${s.bestCombo}.`);
    return world;
  }
  T.stageShot = (name, seed = 'nocturne-01') => {
    const world = name === 'end' ? finalScene(seed) : name === 'danger' ? dangerScene(seed) : firstLight(seed, name);
    world.state.events.length = 0;
    return world;
  };
  T.Rehearsal = Object.freeze({ triangle, tick, wait, orbitTo, walkTo, loseOneLife });
})(globalThis.Thunderloom);
