// 効果音。音声ファイルは使わず、その場で合成する。
const Sound = (() => {
  let ctx = null;
  let master = null;
  let muted = false;
  let gap = 0; // 同じ音をこの時間（ミリ秒）より短い間隔では鳴らさない
  const lastAt = {};

  // ブラウザの制限で、最初の操作のあとでないと音を出せない
  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
  }

  function tone(freq, at = 0, len = 0.12, type = "triangle", vol = 1) {
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + len + 0.02);
  }
  const seq = (notes, step, len, type, vol) => notes.forEach((n, i) => tone(n, i * step, len, type, vol));

  // 音の高さがなめらかに上がる音（ガチャの溜め）
  function sweep(from, to, len, type = "sawtooth", vol = 0.2) {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + len);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + len * 0.8);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + len + 0.02);
  }

  const SOUNDS = {
    tap: () => tone(880, 0, 0.06, "sine", 0.6),
    select: () => seq([660, 990], 0.05, 0.08, "sine", 0.7),
    deny: () => seq([220, 185], 0.08, 0.1, "square", 0.25),
    N: () => seq([523, 659, 784], 0.06, 0.14),
    R: () => seq([523, 659, 784, 1047], 0.06, 0.16),
    SR: () => seq([523, 659, 784, 1047, 1319], 0.06, 0.2),
    SSR: () => { seq([523, 659, 784, 1047, 1319, 1568, 2093], 0.055, 0.3); seq([262, 392, 523], 0.11, 0.4, "sawtooth", 0.2); },
    rare: () => seq([1319, 1568, 2093, 2637], 0.07, 0.25, "sine", 0.6),
    page: () => seq([392, 523], 0.07, 0.1, "sine", 0.6),
    good: () => seq([784, 988, 1175], 0.07, 0.2),
    bad: () => seq([392, 330], 0.12, 0.2),
    coin: () => seq([1319, 1760], 0.04, 0.09, "square", 0.18),
    pay: () => seq([988, 740], 0.05, 0.08, "triangle", 0.5),
    buy: () => seq([880, 1175, 1760], 0.05, 0.12, "square", 0.16),
    happen: () => seq([784, 784, 1047], 0.09, 0.14, "sine", 0.7),
    bell: () => { [660, 1324, 1985].forEach((n, i) => tone(n, 0, 1.4 - i * 0.3, "sine", 0.6 / (i + 1))); seq([2640, 2350, 2640], 0.06, 0.12, "sine", 0.25); },
    // ガチャ: 溜め1～4（だんだん高く）、開封、カットイン
    charge1: () => { sweep(110, 260, 0.45); tone(90, 0, 0.2, "sine", 0.8); },
    charge2: () => { sweep(150, 420, 0.45); tone(110, 0, 0.2, "sine", 0.8); },
    charge3: () => { sweep(200, 700, 0.5); seq([523, 784], 0.1, 0.2, "sine", 0.5); },
    charge4: () => { sweep(260, 1400, 0.6); seq([784, 1047, 1319, 1568], 0.08, 0.25, "sine", 0.5); },
    open: () => { sweep(1800, 200, 0.5, "triangle", 0.4); [523, 784, 1047].forEach((n) => tone(n, 0.05, 0.7)); },
    flyin: () => sweep(400, 1200, 0.18, "sine", 0.25),
    silver: () => seq([1319, 1760, 2093], 0.04, 0.12, "square", 0.18),
    rainbow: () => { seq([523, 659, 784, 1047, 1319, 1568, 2093, 2637], 0.07, 0.4); [262, 330, 392, 523].forEach((n) => tone(n, 0.6, 1.4, "sawtooth", 0.2)); seq([2093, 2637, 3136, 2637, 3136], 0.1, 0.2, "sine", 0.35); },
    gold: () => seq([1047, 1319, 1568, 2093], 0.045, 0.22, "square", 0.22),
    total: () => { seq([523, 523, 523, 698], 0.1, 0.16); [698, 880, 1047].forEach((n) => tone(n, 0.42, 0.7)); },
    year: () => seq([587, 784, 988, 1175], 0.1, 0.3, "sine", 0.7),
  };

  return {
    unlock,
    play(name) {
      const now = performance.now();
      if (!ctx || muted || now - (lastAt[name] ?? -Infinity) < gap) return;
      lastAt[name] = now;
      SOUNDS[name]();
    },
    setGap(ms) { gap = ms; },
    toggle() { muted = !muted; return muted; },
  };
})();
