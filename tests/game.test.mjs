import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

for (const file of ['config', 'random', 'geometry', 'world', 'shots']) await import(`../game/src/${file}.js`);
const T = globalThis.Thunderloom;
const { C, G } = T;
const largeTriangle = [
  { x: C.cx, y: C.cy - 130 },
  { x: C.cx + 130, y: C.cy + 85 },
  { x: C.cx - 130, y: C.cy + 85 },
];
const fixture = (batches = [{ rain: 1, spread: 10 }]) => new T.World({ seed: 'mechanics', silent: true, waves: [batches] });
function steps(world, count, input = {}) { for (let i = 0; i < count; i++) world.step(C.step, input); }
function pinAt(world, point) {
  world.state.player.x = point.x; world.state.player.y = point.y;
  return world.placePin(point);
}
function beginTriangle(world, triangle = largeTriangle) {
  for (let i = 0; i < 3; i++) {
    assert.equal(pinAt(world, triangle[i]), true);
    if (i < 2) steps(world, 16);
  }
}
function close(world, triangle = largeTriangle) { beginTriangle(world, triangle); steps(world, 60); }
function next(world) { for (let i = 0; !world.state.enemies.length && i < 200; i++) steps(world, 1); }

test('triangle geometry includes boundaries and is independent of winding', () => {
  assert.equal(G.inside({ x: C.cx, y: C.cy }, largeTriangle), true);
  assert.equal(G.inside({ x: C.cx, y: C.cy }, [...largeTriangle].reverse()), true);
  assert.equal(G.inside(largeTriangle[0], largeTriangle), true);
  assert.equal(G.inside({ x: C.cx + 175, y: C.cy }, largeTriangle), false);
  assert.ok(G.area(largeTriangle) > 20000);
});
test('nearest point is on the finite segment, not its infinite supporting line', () => {
  assert.deepEqual(G.nearest({ x: 50, y: 10 }, { x: 0, y: 0 }, { x: 20, y: 0 }), { x: 20, y: 0 });
});
test('the pin reach is short even when the mouse points far away', () => {
  const w = fixture(); w.state.player.x = C.cx; w.state.player.y = C.cy;
  assert.equal(w.placePin({ x: C.cx + 10000, y: C.cy }), true);
  assert.ok(Math.abs(G.distance(w.state.pins[0], w.state.player) - C.pinReach) < 1e-8);
});
test('nearby pins and degenerate triangles are rejected without discarding a valid stitch', () => {
  const w = fixture();
  assert.equal(pinAt(w, { x: 740, y: 350 }), true); steps(w, 16);
  assert.equal(pinAt(w, { x: 741, y: 350 }), false);
  assert.equal(w.state.pins.length, 1);
  assert.equal(pinAt(w, { x: 800, y: 350 }), true); steps(w, 16);
  assert.equal(pinAt(w, { x: 850, y: 350 }), false);
  assert.equal(w.state.pins.length, 2);
});
test('cinching is a real half-second delay, with capture only at its end', () => {
  const w = fixture(); beginTriangle(w);
  steps(w, 59); assert.ok(w.state.cinch); assert.equal(w.state.score, 0);
  steps(w, 1); assert.equal(w.state.cinch, null); assert.equal(w.state.score, 25); assert.equal(w.state.panes.length, 1);
});
test('a creature that leaves during the cinch is not captured', () => {
  const w = fixture(); beginTriangle(w);
  const e = w.state.enemies[0]; e.x = C.cx + 150; e.y = C.cy - 30;
  steps(w, 60);
  assert.equal(w.state.score, 0); assert.equal(w.state.combo, 0); assert.equal(w.state.enemies.length, 1);
});
test('points multiply creature values, simultaneous catch size and consecutive combo', () => {
  const w = fixture([{ rain: 2, spread: 10 }, { rain: 3, spread: 10 }]);
  close(w); assert.equal(w.state.score, 100); assert.equal(w.state.combo, 1);
  next(w); close(w);
  assert.equal(w.state.score, 550); assert.equal(w.state.combo, 2); assert.equal(w.state.caught, 5);
});
test('the chain caps at eight and an empty stitch breaks it', () => {
  const w = fixture(Array.from({ length: 10 }, () => ({ rain: 1, spread: 4 })));
  for (let i = 0; i < 9; i++) { close(w); next(w); }
  assert.equal(w.state.combo, 8); assert.equal(w.state.bestCombo, 8);
  const away = [{ x: 855, y: 210 }, { x: 910, y: 255 }, { x: 855, y: 300 }];
  close(w, away);
  assert.equal(w.state.combo, 0); assert.equal(w.state.bestCombo, 8);
});
test('a scissor really hunts and cuts an unfinished edge', () => {
  const w = fixture([{ scissor: 1 }]);
  w.state.combo = 5;
  pinAt(w, { x: 720, y: 270 }); steps(w, 16);
  pinAt(w, { x: 850, y: 270 });
  const e = w.state.enemies[0]; e.x = 780; e.y = 274;
  steps(w, 1);
  assert.equal(w.state.pins.length, 0); assert.equal(w.state.combo, 0); assert.equal(w.state.totalCuts, 1);
});
test('a cut during cinching cancels capture and awards no points', () => {
  const w = fixture([{ rain: 1, scissor: 1 }]); beginTriangle(w);
  const e = w.state.enemies.find((v) => v.kind === 'scissor'); e.x = C.cx; e.y = C.cy + 84;
  steps(w, 60);
  assert.equal(w.state.cinch, null); assert.equal(w.state.panes.length, 0); assert.equal(w.state.score, 0);
});
test('retract removes the last pin, but cannot undo a committed cinch', () => {
  const w = fixture(); pinAt(w, largeTriangle[0]); steps(w, 16); pinAt(w, largeTriangle[1]);
  assert.equal(w.retract(), true); assert.equal(w.state.pins.length, 1);
  w.retract(); beginTriangleAfterCooldown(w);
  function beginTriangleAfterCooldown(world) { steps(world, 16); beginTriangle(world); }
  assert.equal(w.retract(), false); assert.equal(w.state.pins.length, 3);
});
test('a giant survives two distinct triangles and is captured on the third', () => {
  const w = fixture([{ giant: 1 }]);
  close(w); assert.equal(w.state.enemies[0].hp, 2); assert.equal(w.state.score, 0);
  close(w); assert.equal(w.state.enemies[0].hp, 1); assert.equal(w.state.score, 0);
  close(w); assert.equal(w.state.enemies.length, 0); assert.equal(w.state.score, 1500); assert.equal(w.state.caught, 1);
});
test('diagonal movement is normalised and the shuttle stays within the loom', () => {
  const w = fixture(); const p = w.state.player; p.x = C.cx; p.y = C.cy;
  steps(w, 1, { x: 1, y: 1 });
  assert.ok(Math.abs(G.distance(p, { x: C.cx, y: C.cy }) - C.speed * C.step) < 1e-8);
  steps(w, 400, { x: 1, y: 0 });
  assert.ok(G.distance(p, { x: C.cx, y: C.cy }) <= C.radius - 9 + 1e-8);
});
test('contact costs a life, shields briefly, then really reaches game over', () => {
  const w = fixture(); const p = w.state.player;
  p.invulnerable = 0; assert.equal(w.hurt(), true); assert.equal(w.state.lives, 2);
  assert.equal(w.hurt(), false); assert.equal(w.state.lives, 2);
  p.invulnerable = 0; w.hurt(); p.invulnerable = 0; w.hurt();
  assert.equal(w.state.lives, 0); assert.equal(w.state.mode, 'over');
  const time = w.state.time; steps(w, 60); assert.equal(w.state.time, time);
});
test('dash has genuine invulnerability and cannot bypass its cooldown', () => {
  const w = fixture(); steps(w, 1, { x: 1, dash: true });
  assert.ok(w.state.player.dashTime > 0); assert.ok(w.state.player.cooldown > 1.5);
  assert.equal(w.hurt(), false);
  steps(w, 25); const cd = w.state.player.cooldown;
  steps(w, 1, { x: -1, dash: true });
  assert.ok(w.state.player.cooldown < cd); assert.equal(w.state.player.dashTime, 0);
});
test('clearing the last formation advances the wave through normal simulation', () => {
  const w = fixture([{ rain: 1 }]); close(w); steps(w, 140);
  assert.equal(w.state.wave, 2); assert.ok(w.state.enemies.some((e) => e.kind === 'needle'));
});
test('enemy mixes escalate and every fourth procedural wave has a giant', () => {
  const w = fixture();
  assert.ok(w.planWave(2).some((b) => b.needle > 0));
  assert.ok(w.planWave(3).some((b) => b.scissor > 0));
  for (const wave of [4, 8, 12, 16]) assert.equal(w.planWave(wave)[0].giant, 1);
  assert.ok(w.planWave(15).reduce((n, b) => n + b.rain, 0) > w.planWave(1).reduce((n, b) => n + b.rain, 0));
});
test('a needle warns before striking along the locked marked path', () => {
  const w = fixture([{ needle: 1, openingDelay: 0.01 }]);
  steps(w, 3); const e = w.state.enemies[0];
  assert.equal(e.action, 'warn'); const path = { ...e.telegraph }, initial = { x: e.x, y: e.y };
  steps(w, 80); assert.equal(e.action, 'warn'); assert.deepEqual(e.telegraph, path);
  steps(w, 40); assert.equal(e.action, 'strike'); assert.ok(G.distance(e, initial) > 3);
});
test('glass has no collision and fades independently of later captures', () => {
  const w = fixture(); close(w); const pane = w.state.panes[0]; steps(w, 130);
  assert.ok(pane.age > 1); assert.equal(w.state.lives, 3);
});

for (const seed of ['0', '1', '2', '42', 'glass', 'thunder', '2026', 'nocturne-01', 'bounty', '999999']) {
  for (const name of ['start', 'play', 'danger', 'end']) {
    test(`rehearsal ${name}, seed ${seed}: real outcome and required composition`, () => {
      const s = T.stageShot(name, seed).state;
      if (name === 'start') {
        assert.equal(s.score, 1250); assert.equal(s.wave, 1); assert.equal(s.lives, 3);
        assert.equal(s.panes.length, 2); assert.equal(s.pins.length, 2); assert.equal(s.enemies.length, 5);
      } else if (name === 'play') {
        assert.equal(s.lastCapture.count, 8); assert.equal(s.combo, 6);
        assert.equal(s.lastCapture.label, '8 CAUGHT · ×6 COMBO');
        assert.ok(s.panes.at(-1).age < 0.2); assert.equal(s.panes.at(-1).caught.length, 8);
      } else if (name === 'danger') {
        assert.equal(s.wave, 8); assert.equal(s.lives, 1); assert.equal(s.pins.length, 2);
        assert.ok(s.panes.length >= 15); assert.ok(s.enemies.some((e) => e.kind === 'giant' && e.hp === 3));
        assert.ok(s.enemies.some((e) => e.kind === 'needle' && e.telegraph));
        assert.ok(s.enemies.some((e) => e.kind === 'scissor' && e.target && G.distance(e, e.target) < 65));
        assert.ok(s.player.trail.some((p) => p.dash));
      } else {
        assert.equal(s.mode, 'over'); assert.equal(s.score, 48750); assert.equal(s.wave, 9); assert.equal(s.bestCombo, 8);
        assert.ok(s.panes.length >= 20);
      }
    });
  }
}
test('equal seeds reproduce complete world bytes, not just the scoreboard', () => {
  assert.equal(JSON.stringify(T.stageShot('danger', 'repeat').state), JSON.stringify(T.stageShot('danger', 'repeat').state));
  assert.notEqual(JSON.stringify(T.stageShot('start', 'a').state), JSON.stringify(T.stageShot('start', 'b').state));
});

function browserHarness(search = '') {
  const listeners = new Map(), canvasListeners = new Map(), storage = new Map(), texts = [];
  const add = (map, name, fn) => { if (!map.has(name)) map.set(name, []); map.get(name).push(fn); };
  const gradient = { addColorStop() {} };
  const context = new Proxy({
    measureText: (s) => ({ width: s.length * 8 }),
    fillText: (s, x, y) => texts.push({ text: s, x, y }),
    createLinearGradient: () => gradient, createRadialGradient: () => gradient,
  }, { get: (object, key) => key in object ? object[key] : () => {} });
  const canvas = { width: 1280, height: 480, getContext: () => context, addEventListener: (n, f) => add(canvasListeners, n, f), getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 480 }), focus() {} };
  const accessible = {}, docListeners = new Map();
  let callback;
  const sandbox = vm.createContext({
    console, URLSearchParams, location: { search }, devicePixelRatio: 1,
    document: { hidden: false, documentElement: { dataset: {} }, getElementById: (id) => id === 'loom' ? canvas : accessible, addEventListener: (n, f) => add(docListeners, n, f) },
    localStorage: { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    addEventListener: (n, f) => add(listeners, n, f), requestAnimationFrame: (fn) => { callback = fn; },
  });
  for (const name of ['config', 'random', 'geometry', 'world', 'audio', 'input', 'render', 'shots', 'main']) vm.runInContext(fs.readFileSync(new URL(`../game/src/${name}.js`, import.meta.url), 'utf8'), sandbox, { filename: `${name}.js` });
  let timestamp = 1000;
  const frame = (n = 1) => { for (let i = 0; i < n; i++) { timestamp += 16.6666667; callback(timestamp); } };
  const key = (code) => { for (const fn of listeners.get('keydown') || []) fn({ code, repeat: false, preventDefault() {} }); };
  const click = (button = 0, x = 800, y = 300) => { for (const fn of canvasListeners.get('pointerdown') || []) fn({ button, clientX: x, clientY: y, preventDefault() {} }); };
  return { frame, key, click, snapshot: () => sandbox.thunderloom.snapshot(), storage, texts, sandbox };
}
test('all real rendering functions execute against the Canvas contract', () => {
  for (const name of ['start', 'play', 'danger', 'end']) {
    const b = browserHarness(`?shot=${name}&seed=smoke`);
    assert.equal(b.sandbox.__THUNDERLOOM_READY__, true);
    // Tracked labels intentionally draw individual glyphs for portable spacing.
    const row = (y) => b.texts.filter((p) => p.y === y).map((p) => p.text).join('');
    assert.ok(row(23).includes('SCORE'));
    assert.ok(row(26).includes('LIVES'));
    assert.ok(row(26).includes('WAVE'));
  }
});
test('title click begins a clean run without dropping a pin', () => {
  const b = browserHarness(); b.frame(); assert.equal(b.snapshot().screen, 'title');
  b.click(); b.frame(2); assert.equal(b.snapshot().screen, 'play'); assert.equal(b.snapshot().pins, 0); assert.equal(b.snapshot().score, 0);
  b.click(); b.frame(2); assert.equal(b.snapshot().pins, 1);
  b.click(2); b.frame(2); assert.equal(b.snapshot().pins, 0);
});
test('keyboard pause, mute and instant restart use the real input adapter', () => {
  const b = browserHarness(); b.frame(); b.key('Enter'); b.frame(2);
  assert.equal(b.snapshot().lives, 3); assert.equal(b.snapshot().wave, 1);
  b.key('KeyP'); b.frame(); const t = b.snapshot().time; b.frame(30);
  assert.equal(b.snapshot().paused, true); assert.equal(b.snapshot().time, t);
  b.key('Escape'); b.frame(2); assert.equal(b.snapshot().paused, false); assert.ok(b.snapshot().time > t);
  b.key('KeyM'); b.frame(); assert.equal(b.storage.get('thunderloom-muted'), 'true');
  b.key('KeyR'); b.frame(); assert.equal(b.snapshot().score, 0); assert.equal(b.snapshot().pins, 0);
});
test('staged scenes stay frozen and Enter reweaves from a real game-over screen', () => {
  const b = browserHarness('?shot=end'); b.frame(); const before = JSON.stringify(b.snapshot()); b.frame(90);
  assert.equal(JSON.stringify(b.snapshot()), before); assert.equal(b.snapshot().screen, 'over');
  b.key('Enter'); b.frame(2);
  assert.equal(b.snapshot().screen, 'play'); assert.equal(b.snapshot().lives, 3); assert.equal(b.snapshot().score, 0); assert.equal(b.snapshot().shot, null);
});
