/* A fixed-step loop keeps timing independent of monitor refresh rate. */
'use strict';
((T) => {
  const canvas = document.getElementById('loom');
  const status = document.getElementById('accessible-status');
  const params = new URLSearchParams(location.search);
  const seed = params.get('seed') || 'nocturne-01';
  const requested = params.get('shot');
  let shot = ['start', 'play', 'danger', 'end'].includes(requested) ? requested : null;
  let world = shot ? T.stageShot(shot, seed) : T.stageShot('start', seed);
  let screen = shot ? world.state.mode : 'title';
  let paused = false, last = 0, accumulator = 0;
  let pending = { pin: false, retract: false, dash: false };
  const sound = new T.Sound();
  try { sound.setMuted(localStorage.getItem('thunderloom-muted') === 'true'); } catch { /* Local files may disallow persistence. */ }
  const input = new T.Input(canvas, () => sound.unlock());
  const renderer = new T.Renderer(canvas);
  const restart = () => {
    world = new T.World({ seed });
    shot = null; screen = 'play'; paused = false; accumulator = 0;
    pending = { pin: false, retract: false, dash: false };
    input.clear(); sound.lastPulse = -10; sound.stopCinch();
    document.documentElement.dataset.shot = '';
  };
  const pause = () => {
    if (screen !== 'play' || shot) return;
    paused = !paused; accumulator = 0;
    pending = { pin: false, retract: false, dash: false }; sound.stopCinch();
  };
  globalThis.addEventListener('blur', () => { if (screen === 'play' && !shot && !paused) pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play' && !shot && !paused) pause(); });
  let lastStatus = '';
  function frame(timestamp) {
    const dt = last ? Math.min(0.1, (timestamp - last) / 1000) : 0;
    last = timestamp;
    const controls = input.read();
    if (controls.mute) {
      sound.setMuted(!sound.muted);
      try { localStorage.setItem('thunderloom-muted', String(sound.muted)); } catch { /* Optional setting. */ }
    }
    if (controls.restart || controls.enter && (screen !== 'play' || shot) || controls.pin && screen === 'title') {
      restart();
      controls.pin = false; controls.retract = false; controls.dash = false;
      controls.x = 0; controls.y = 0;
    }
    else if (controls.pause) pause();
    if (screen === 'play' && !paused && !shot) {
      pending.pin ||= controls.pin; pending.retract ||= controls.retract; pending.dash ||= controls.dash;
      accumulator += dt;
      while (accumulator >= T.C.step) {
        world.step(T.C.step, { ...controls, ...pending });
        pending = { pin: false, retract: false, dash: false };
        accumulator -= T.C.step;
        if (world.state.mode === 'over') {
          screen = 'over'; accumulator = 0;
          try { localStorage.setItem('thunderloom-best', String(Math.max(world.state.score, Number(localStorage.getItem('thunderloom-best')) || 0))); } catch { /* Optional record. */ }
          break;
        }
      }
      sound.update(world.state);
    }
    renderer.render(world.state, { screen, paused, aim: shot ? world.shotAim : input.aim, shot, muted: sound.muted });
    const label = `${screen === 'over' ? 'Game over. Final score' : 'Score'} ${world.state.score}. Lives ${world.state.lives}. Wave ${world.state.wave}. Combo ${world.state.combo}.${paused ? ' Paused.' : ''}`;
    if (label !== lastStatus) { status.textContent = label; lastStatus = label; }
    globalThis.requestAnimationFrame(frame);
  }
  // A compact read-only snapshot also makes local browser QA straightforward.
  globalThis.thunderloom = Object.freeze({
    snapshot: () => ({ screen, paused, shot, score: world.state.score, lives: world.state.lives, wave: world.state.wave, combo: world.state.combo, bestCombo: world.state.bestCombo, panes: world.state.panes.length, pins: world.state.pins.length, creatures: world.state.enemies.length, time: world.state.time }),
  });
  renderer.render(world.state, { screen, aim: world.shotAim, shot, muted: sound.muted });
  document.documentElement.dataset.ready = 'true';
  document.documentElement.dataset.shot = shot || '';
  globalThis.__THUNDERLOOM_READY__ = true;
  globalThis.requestAnimationFrame(frame);
})(globalThis.Thunderloom);
