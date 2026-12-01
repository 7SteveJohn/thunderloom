/* A small, entirely local instrument. No fetched samples, recordings or music. */
'use strict';
((T) => {
  class Sound {
    constructor() { this.context = null; this.muted = false; this.lastPulse = -10; this.cinch = null; }
    async unlock() {
      try {
        if (!this.context) {
          const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
          if (!Context) return;
          this.context = new Context();
          this.master = this.context.createGain();
          this.master.gain.value = this.muted ? 0 : 0.48;
          this.master.connect(this.context.destination);
        }
        if (this.context.state === 'suspended') await this.context.resume();
      } catch { /* A muted or unavailable audio device never prevents play. */ }
    }
    setMuted(value) {
      this.muted = value;
      if (this.context) this.master.gain.setTargetAtTime(value ? 0 : 0.48, this.context.currentTime, 0.025);
    }
    tone(frequency, duration = 0.3, volume = 0.07, kind = 'sine', delay = 0, endFrequency = null) {
      const a = this.context;
      if (!a || a.state !== 'running' || this.muted) return null;
      const oscillator = a.createOscillator(), envelope = a.createGain(), start = a.currentTime + delay;
      oscillator.type = kind;
      oscillator.frequency.setValueAtTime(frequency, start);
      if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.012, duration / 4));
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(envelope); envelope.connect(this.master);
      oscillator.start(start); oscillator.stop(start + duration + 0.03);
      oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
      return { oscillator, envelope };
    }
    stopCinch() {
      if (!this.cinch || !this.context) return;
      try { this.cinch.envelope.gain.cancelScheduledValues(this.context.currentTime); this.cinch.envelope.gain.setTargetAtTime(0.0001, this.context.currentTime, 0.015); } catch { /* Voice already ended. */ }
      this.cinch = null;
    }
    play(event) {
      switch (event.type) {
        case 'pin': this.tone([392, 493.88, 587.33][event.note - 1], 0.27, 0.12, 'triangle'); this.tone(1174, 0.09, 0.024); break;
        case 'cinch': this.cinch = this.tone(180, 0.5, 0.045, 'triangle', 0, 760); break;
        case 'capture': {
          this.stopCinch();
          const notes = [261.63, 329.63, 392, 523.25, 659.25, 783.99, 1046.5, 1318.5];
          const count = Math.min(8, 2 + event.combo);
          for (let i = 0; i < count; i++) {
            this.tone(notes[i], 0.9 + i * 0.07, 0.062 / (1 + i * 0.12), 'sine', i * 0.018);
            this.tone(notes[i] * 2.002, 0.25, 0.008, 'sine', i * 0.018);
          }
          break;
        }
        case 'cut': this.stopCinch(); this.tone(160, 0.18, 0.09, 'sawtooth', 0, 57); break;
        case 'empty': this.stopCinch(); this.tone(190, 0.35, 0.05, 'triangle', 0, 115); break;
        case 'retract': this.tone(300, 0.12, 0.04, 'triangle', 0, 180); break;
        case 'deny': this.tone(110, 0.08, 0.05); break;
        case 'dash': this.tone(520, 0.18, 0.04, 'triangle', 0, 110); break;
        case 'thunder': this.tone(48, 0.65, 0.14, 'sine', 0, 29); this.tone(63, 0.5, 0.06, 'triangle'); break;
        case 'needle': this.tone(800, 0.14, 0.025, 'triangle', 0, 220); break;
        case 'hurt': this.tone(90, 0.45, 0.1, 'triangle', 0, 35); this.tone(117, 0.3, 0.07); break;
        case 'wave': this.tone(196, 0.5, 0.05); this.tone(293.66, 0.65, 0.04, 'sine', 0.12); break;
        case 'over': for (const [i, f] of [392, 329.63, 261.63, 130.81].entries()) this.tone(f, 1.4, 0.055, 'sine', i * 0.16); break;
      }
    }
    update(state) {
      for (const event of state.events.splice(0)) this.play(event);
      if (state.time - this.lastPulse > 1.8 && state.enemies.some((e) => e.kind !== 'rain' && T.G.distance(e, state.player) < 115)) {
        this.lastPulse = state.time;
        this.play({ type: 'thunder' });
      }
    }
  }
  T.Sound = Sound;
})(globalThis.Thunderloom);
