/* A repeatable integer generator keeps both gameplay replays and stills reproducible. */
'use strict';
((T) => {
  T.seedFrom = (value) => {
    const text = String(value ?? 'thunderloom');
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return h >>> 0;
  };
  T.random = (seed) => {
    let n = seed >>> 0;
    return () => {
      n = (n + 0x6d2b79f5) | 0;
      let x = Math.imul(n ^ n >>> 15, 1 | n);
      x ^= x + Math.imul(x ^ x >>> 7, 61 | x);
      return ((x ^ x >>> 14) >>> 0) / 4294967296;
    };
  };
})(globalThis.Thunderloom);
