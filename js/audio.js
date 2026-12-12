// 効果音。音声ファイルは使わず、その場で合成する。
const Sound = (() => {
  let ctx = null;
  let master = null;
  let muted = false;
  const VOLUME = 0.22; // 全体の音量
  let gap = 0; // 同じ音をこの時間（ミリ秒）より短い間隔では鳴らさない
  const lastAt = {};

  // ブラウザの制限で、最初の操作のあとでないと音を出せない
  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : VOLUME;
      master.connect(ctx.destination);
    }
    wakeUp();
  }
  // 止まっていたら動かす。iPhone では電話や画面ロックのあと "interrupted" になる
  const wakeUp = () => (ctx.state === "running" ? Promise.resolve() : ctx.resume().catch(() => {}));

  // 画面を見ていない間は音を止める
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else wakeUp();
  });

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
    charge1: () => { sweep(110, 260, 0.45, "sawtooth", 0.16); tone(90, 0, 0.2, "sine", 0.6); },
    charge2: () => { sweep(150, 420, 0.45, "sawtooth", 0.24); tone(110, 0, 0.2, "sine", 0.8); },
    charge3: () => { sweep(200, 700, 0.5, "sawtooth", 0.36); seq([523, 784], 0.1, 0.2, "sine", 0.9); },
    charge4: () => { sweep(260, 1400, 0.6, "sawtooth", 0.46); seq([784, 1047, 1319, 1568], 0.08, 0.25, "sine", 1); },
    open: () => { sweep(1800, 200, 0.5, "triangle", 0.4); [523, 784, 1047].forEach((n) => tone(n, 0.05, 0.7)); },
    flyin: () => sweep(400, 1200, 0.18, "sine", 0.25),
    // ポチ袋: ふつう（coin）→ 銀 → 金 → 虹 の順に大きく
    silver: () => { seq([1319, 1760, 2093], 0.04, 0.14, "square", 0.2); seq([1319, 1760, 2093], 0.04, 0.16, "triangle", 0.6); },
    rainbow: () => { seq([523, 659, 784, 1047, 1319, 1568, 2093, 2637], 0.07, 0.45, "triangle", 1.3); [262, 330, 392, 523].forEach((n) => tone(n, 0.6, 1.4, "sawtooth", 0.26)); seq([2093, 2637, 3136, 2637, 3136], 0.1, 0.2, "sine", 0.35); },
    gold: () => { seq([1047, 1319, 1568, 2093], 0.045, 0.26, "square", 0.22); seq([1047, 1319, 1568, 2093], 0.045, 0.32, "triangle", 1); },
    total: () => { seq([523, 523, 523, 698], 0.1, 0.16); [698, 880, 1047].forEach((n) => tone(n, 0.42, 0.7)); },
    year: () => seq([587, 784, 988, 1175], 0.1, 0.3, "sine", 0.7),
  };

  return {
    unlock,
    play(name) {
      const now = performance.now();
      if (!ctx || muted || now - (lastAt[name] ?? -Infinity) < gap) return;
      lastAt[name] = now;
      if (ctx.state === "running") return SOUNDS[name]();
      // 止まっている間の音をためると、動いたときにまとめて鳴る。すぐ動いたときだけ鳴らす
      if (document.hidden) return;
      wakeUp().then(() => {
        if (ctx.state === "running" && !muted && performance.now() - now < 300) SOUNDS[name]();
      });
    },
    setGap(ms) { gap = ms; },
    toggle() {
      muted = !muted;
      if (master) master.gain.setTargetAtTime(muted ? 0 : VOLUME, ctx.currentTime, 0.01); // 鳴っている途中の音も消す
      return muted;
    },
  };
})();
