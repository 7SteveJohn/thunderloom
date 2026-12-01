/* Input stores held directions separately from single-use actions. */
'use strict';
((T) => {
  class Input {
    constructor(canvas, unlock) {
      this.keys = new Set(); this.actions = new Set();
      this.aim = { x: T.C.cx, y: T.C.cy };
      this.canvas = canvas;
      this.unlock = unlock;
      const valid = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Space', 'Enter', 'KeyR', 'KeyM', 'KeyP', 'Escape']);
      globalThis.addEventListener('keydown', (event) => {
        if (!valid.has(event.code)) return;
        event.preventDefault();
        this.unlock();
        this.keys.add(event.code);
        if (!event.repeat) this.actions.add(event.code);
      });
      globalThis.addEventListener('keyup', (event) => this.keys.delete(event.code));
      globalThis.addEventListener('blur', () => this.clear());
      canvas.addEventListener('pointermove', (event) => this.point(event));
      canvas.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 && event.button !== 2) return;
        event.preventDefault(); this.point(event); this.unlock(); canvas.focus();
        this.actions.add(event.button === 0 ? 'pin' : 'retract');
      });
      canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    }
    point(event) {
      const box = this.canvas.getBoundingClientRect();
      this.aim.x = (event.clientX - box.left) / box.width * T.C.width;
      this.aim.y = (event.clientY - box.top) / box.height * T.C.height;
    }
    clear() { this.keys.clear(); this.actions.clear(); }
    read() {
      const has = (...codes) => codes.some((code) => this.keys.has(code));
      const action = (...codes) => codes.some((code) => this.actions.has(code));
      const result = {
        x: Number(has('KeyD', 'ArrowRight')) - Number(has('KeyA', 'ArrowLeft')),
        y: Number(has('KeyS', 'ArrowDown')) - Number(has('KeyW', 'ArrowUp')),
        aim: { ...this.aim }, dash: action('Space'), pin: action('pin'), retract: action('retract'),
        enter: action('Enter'), restart: action('KeyR'), mute: action('KeyM'), pause: action('KeyP', 'Escape'),
      };
      this.actions.clear();
      return result;
    }
  }
  T.Input = Input;
})(globalThis.Thunderloom);
