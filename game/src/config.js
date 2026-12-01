/* Shared dimensions and tuning. The world always runs at 120 fixed steps/second. */
'use strict';
globalThis.Thunderloom = {};
((T) => {
  T.C = Object.freeze({
    width: 1280, height: 480, cx: 774, cy: 259, radius: 184, step: 1 / 120,
    speed: 168, dashSpeed: 610, dashDuration: 0.17, dashCooldown: 1.65,
    pinReach: 29, pinSpacing: 28, minArea: 700, cinchTime: 0.5,
    respawnShield: 1.9, maxCombo: 8,
    colors: ['#54e2cf', '#d18af1', '#f2b65b', '#6dacf9', '#ef7e9e', '#a9d979'],
    ink: '#080e1d', paper: '#f6ebd3', brass: '#c2a46f', muted: '#7e91a2',
  });
  T.VERSION = '1.0.0';
})(globalThis.Thunderloom);
