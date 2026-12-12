// 主人公と背景の絵（SVG）。画像を用意した場合は config.js の characterImages で差し替える。
const Art = (() => {
  const LOOKS = [
    { r: 60, torso: 62, leg: 34, sh: 27, hip: 33, top: "#8fd3f7", topDark: "#6dbbe6", sleeve: "#8fd3f7", leg1: "#3f5a8a", shorts: true, shoe: "#ff8a5c" },
    { r: 55, torso: 72, leg: 60, sh: 28, hip: 27, top: "#ffc93c", topDark: "#f0ae1b", sleeve: "#ffc93c", leg1: "#4d6fa8", shorts: true, shoe: "#e8506a" },
    { r: 50, torso: 86, leg: 94, sh: 31, hip: 27, top: "#33436b", topDark: "#26345a", sleeve: "#ffffff", leg1: "#4a5675", shorts: false, shoe: "#ffffff" },
    { r: 46, torso: 96, leg: 114, sh: 34, hip: 28, top: "#2b3a63", topDark: "#1f2b4d", sleeve: "#2b3a63", leg1: "#8b93a6", shorts: false, shoe: "#5b3a2a" },
  ];
  const SKIN = "#ffe0cc";
  const SKIN_SHADE = "#f7c3a8";
  const HAIR = "#6b4536";
  const HAIR_DARK = "#523226";

  function head(stage, mood) {
    const eyes =
      mood === "happy"
        ? `<g fill="none" stroke="#4a2c22" stroke-width="4.5" stroke-linecap="round">
             <path d="M-33,15 Q-23,1 -13,15"/><path d="M13,15 Q23,1 33,15"/></g>`
        : [-23, 23].map((x) => `<g class="eye" transform="translate(${x},12)">
             <ellipse rx="10" ry="13.5" fill="#4a2c22"/>
             <ellipse cy="4" rx="7.5" ry="8.5" fill="#a8623c"/>
             <ellipse cy="-1" rx="4.5" ry="6" fill="#33190f"/>
             <circle cx="-3.5" cy="-5.5" r="3.8" fill="#fff"/><circle cx="4" cy="6" r="2" fill="#fff" opacity=".85"/>
             <path d="M-12,-6 Q0,-19 12,-6" fill="none" stroke="#3a2018" stroke-width="3.6" stroke-linecap="round"/></g>`).join("");
    const mouth =
      mood === "happy"
        ? `<path d="M-11,29 Q0,33 11,29 Q9,45 0,45 Q-9,45 -11,29Z" fill="#c8463f"/><path d="M-6,41 Q0,36 6,41 Q3,45 0,45 Q-3,45 -6,41Z" fill="#ff9a94"/>`
        : `<path d="M-8,32 Q0,40 8,32" fill="none" stroke="#b0563f" stroke-width="3" stroke-linecap="round"/>`;
    const hat =
      stage === 0
        ? `<path d="M-60,-30 C-58,-96 58,-96 60,-30Z" fill="#ffd53e"/>
           <path d="M-59,-40 Q0,-24 59,-40 L60,-30 Q0,-14 -60,-30Z" fill="#f2688b"/>
           <path d="M-78,-26 Q0,-52 78,-26 Q0,-6 -78,-26Z" fill="#ffc81f"/>`
        : `<path d="M-2,-74 C-8,-90 6,-99 18,-93 C9,-90 6,-83 7,-74Z" fill="${HAIR}"/>`;
    return `
      <path d="M-64,0 C-72,-58 -38,-80 0,-80 C38,-80 72,-58 64,0 C68,26 60,44 46,50 L-46,50 C-60,44 -68,26 -64,0Z" fill="${HAIR_DARK}"/>
      <circle cx="-55" cy="12" r="9" fill="${SKIN_SHADE}"/><circle cx="55" cy="12" r="9" fill="${SKIN_SHADE}"/>
      <path d="M-54,-5 C-55,33 -30,57 0,57 C30,57 55,33 54,-5 C54,-45 30,-60 0,-60 C-30,-60 -54,-45 -54,-5Z" fill="${SKIN}"/>
      <ellipse cx="-36" cy="30" rx="9" ry="5.5" fill="#ff9d98" opacity=".6"/><ellipse cx="36" cy="30" rx="9" ry="5.5" fill="#ff9d98" opacity=".6"/>
      ${eyes}${mouth}
      <path d="M-60,10 C-69,-48 -38,-78 0,-78 C38,-78 69,-48 60,10 C57,-4 52,-16 45,-24 C44,-14 41,-7 36,-3 C34,-16 28,-26 18,-32 C16,-20 8,-10 -4,-6 C0,-16 0,-24 -2,-32 C-13,-26 -24,-16 -30,-3 C-34,-9 -37,-16 -37,-24 C-48,-16 -56,-4 -60,10Z" fill="${HAIR}"/>
      <path d="M-40,-46 C-22,-62 20,-62 40,-46" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".28"/>
      <path d="M-31,-9 Q-23,-14 -15,-10 M15,-10 Q23,-14 31,-9" fill="none" stroke="${HAIR_DARK}" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>
      ${hat}`;
  }

  function clothes(stage, y0, y1, L) {
    const mid = (y0 + y1) / 2;
    if (stage === 0)
      return `<path d="M84,${y0 + 1} Q100,${y0 + 22} 116,${y0 + 1} L122,${y0 + 14} Q100,${y0 + 32} 78,${y0 + 14}Z" fill="#fff"/>
        <path d="M100,${y0 + 24} V${y1 - 6}" stroke="${L.topDark}" stroke-width="2"/>
        <circle cx="106" cy="${mid + 4}" r="2.6" fill="#fff"/><circle cx="106" cy="${mid + 18}" r="2.6" fill="#fff"/>
        <path d="M80,${mid + 2} l6,0 4,6 -7,7 -7,-7Z" fill="#ff7d9c"/>`;
    if (stage === 1)
      return `<path d="M88,${y0 + 2} Q100,${y0 + 14} 112,${y0 + 2}" fill="none" stroke="#fff" stroke-width="5"/>
        <path d="M81,${y0 + 4} Q78,${mid} 79,${y1 - 14} M119,${y0 + 4} Q122,${mid} 121,${y1 - 14}" fill="none" stroke="#8d5a3b" stroke-width="8" stroke-linecap="round"/>
        <path d="M100,${mid - 8} l4.4,9 9.9,1.3 -7.2,6.9 1.8,9.8 -8.9,-4.8 -8.9,4.8 1.8,-9.8 -7.2,-6.9 9.9,-1.3Z" fill="#fff"/>`;
    const shirt = `<path d="M86,${y0} L100,${y0 + 40} L114,${y0}Z" fill="#fff"/>`;
    if (stage === 2)
      return `${shirt}<path d="M86,${y0} L100,${y0 + 40} L114,${y0}" fill="none" stroke="#e7b94a" stroke-width="3"/>
        <path d="M97,${y0 + 9} h6 l3,20 -6,7 -6,-7Z" fill="#3c8fd8"/>`;
    return `${shirt}<path d="M97,${y0 + 7} h6 l3,22 -6,9 -6,-9Z" fill="#d8394f"/>
      <path d="M84,${y0} L76,${y0 + 18} L100,${y0 + 46} L124,${y0 + 18} L116,${y0} L100,${y0 + 40}Z" fill="${L.topDark}"/>
      <path d="M100,${y0 + 46} V${y1}" stroke="${L.topDark}" stroke-width="2.5"/>
      <circle cx="105" cy="${y0 + 58}" r="2.6" fill="#e7b94a"/><circle cx="105" cy="${y0 + 72}" r="2.6" fill="#e7b94a"/>
      <path d="M112,${y0 + 32} h11 v7 q-5.5,7 -11,0Z" fill="#e7b94a"/>`;
  }

  function character(stage, mood = "normal") {
    const custom = CONFIG.characterImages[stage];
    if (custom) return `<img class="chara-img" src="${custom}" alt="主人公">`;

    const L = LOOKS[stage];
    const ground = 352;
    const hipY = ground - L.leg;
    const neckY = hipY - L.torso;
    const headY = neckY - L.r * 0.82;
    const s = L.r / 60;
    const armY = neckY + 13;
    const reach = L.torso * 0.8;
    const happy = mood === "happy";
    const arm = (d) => {
      const x0 = 100 + d * (L.sh - 4);
      const x1 = 100 + d * (L.sh + (happy ? 30 : 12));
      const y1 = happy ? armY - reach * 0.55 : armY + reach;
      const cx = 100 + d * (L.sh + (happy ? 28 : 13));
      const cy = happy ? armY + 14 : armY + reach * 0.45;
      return `<path d="M${x0},${armY} Q${cx},${cy} ${x1},${y1}" fill="none" stroke="${L.sleeve}" stroke-width="16" stroke-linecap="round"/>
        <circle cx="${x1}" cy="${y1}" r="8.5" fill="${SKIN}"/>`;
    };
    const legX = L.hip * 0.46;
    const legs = [-1, 1].map((d) => {
      const x = 100 + d * legX;
      const cut = L.shorts ? hipY + L.leg * 0.4 : ground - 8;
      return `<path d="M${x},${hipY - 4} V${ground - 6}" stroke="${SKIN}" stroke-width="15"/>
        <path d="M${x},${hipY - 6} V${cut}" stroke="${L.leg1}" stroke-width="${legX * 2 - 1}"/>
        ${L.shorts ? `<path d="M${x},${ground - 16} V${ground - 6}" stroke="#fff" stroke-width="15"/>` : ""}
        <path d="M${x - 10},${ground + 3} q0,-13 10,-13 q10,0 10,13Z" fill="${L.shoe}"/>`;
    }).join("");
    const bag = stage === 1
      ? `<rect x="64" y="${neckY + 6}" width="72" height="${L.torso - 10}" rx="14" fill="#a66d48"/>` : "";
    return `<svg class="chara" viewBox="0 0 200 360" aria-hidden="true">
      <ellipse cx="100" cy="354" rx="46" ry="6" fill="#23304f" opacity=".2"/>
      <g class="chara-body">
        ${bag}${legs}${happy ? "" : arm(-1) + arm(1)}
        <rect x="91" y="${neckY - 12}" width="18" height="22" fill="${SKIN_SHADE}"/>
        <path d="M${100 - L.sh},${neckY + 12} Q${100 - L.sh},${neckY} ${100 - L.sh + 13},${neckY} H${100 + L.sh - 13} Q${100 + L.sh},${neckY} ${100 + L.sh},${neckY + 12} L${100 + L.hip},${hipY} Q100,${hipY + 7} ${100 - L.hip},${hipY}Z" fill="${L.top}"/>
        ${clothes(stage, neckY, hipY, L)}
        ${happy ? arm(-1) + arm(1) : ""}
        <g class="chara-head" transform="translate(100,${headY}) scale(${s})">${head(stage, mood)}</g>
      </g></svg>`;
  }

  // 背景。年代ごとに空の色と建物が変わる。
  const SKIES = [["#7fd0ff", "#e9f8ff"], ["#58b8ff", "#e4f5ff"], ["#6aa8f5", "#ffeadb"], ["#7c8ff0", "#ffd9d2"]];
  const tree = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})"><rect x="-5" y="-30" width="10" height="34" rx="3" fill="#a4764f"/><circle cy="-52" r="30" fill="#5fbf7a"/><circle cx="-20" cy="-38" r="20" fill="#53b06f"/><circle cx="19" cy="-40" r="22" fill="#6fcb88"/></g>`;
  const cloud = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})" fill="#fff" opacity=".85"><circle r="22"/><circle cx="26" cy="-10" r="28"/><circle cx="56" cy="0" r="22"/><rect x="-10" y="0" width="76" height="22" rx="11"/></g>`;

  function building(stage) {
    const win = (x, y, w = 24, h = 26) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#bfe4fb"/><path d="M${x + w / 2},${y} v${h}" stroke="#fff" stroke-width="2.5"/>`;
    if (stage === 0)
      return `<path d="M30,460 V370 L110,315 L190,370 V460Z" fill="#fff1d6"/><path d="M16,374 L110,304 L204,374 L192,384 L110,324 L28,384Z" fill="#ff8f70"/>
        <circle cx="110" cy="360" r="14" fill="#bfe4fb"/><rect x="92" y="404" width="36" height="56" rx="18" fill="#7cc7a2"/>${win(46, 404)}${win(150, 404)}
        <g stroke-width="7" fill="none" stroke-linecap="round"><path d="M280,460 L300,376 M346,460 L326,376" stroke="#f2688b"/><path d="M296,378 H332" stroke="#f2688b"/><path d="M332,380 Q344,448 386,456" stroke="#ffc93c" stroke-width="12"/></g>`;
    const body = ["", "#fff6e4", "#eef1f7", "#f3e4dc"][stage];
    const roof = ["", "#e98a6b", "#7f93bd", "#a75d52"][stage];
    let w = "";
    for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) if (c !== 4) w += win(16 + c * 43, 334 + r * 42);
    return `<rect x="0" y="318" width="400" height="142" fill="${body}"/><rect x="0" y="308" width="400" height="12" fill="${roof}"/>
      <path d="M168,308 V270 L200,246 L232,270 V308Z" fill="${body}"/><path d="M160,274 L200,240 L240,274Z" fill="${roof}"/>
      <circle cx="200" cy="286" r="13" fill="#fff" stroke="${roof}" stroke-width="3"/><path d="M200,278 V286 H206" stroke="#56607a" stroke-width="2.5" fill="none"/>
      <rect x="180" y="320" width="40" height="140" fill="${roof}" opacity=".25"/><rect x="182" y="412" width="36" height="48" rx="4" fill="#8fb4cf"/>${w}`;
  }

  function background(stage) {
    const [a, b] = SKIES[stage];
    return `<svg viewBox="0 0 400 711" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
      <linearGradient id="soil" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f6dfbd"/><stop offset="1" stop-color="#e2b98c"/></linearGradient></defs>
      <rect y="-200" width="400" height="200" fill="${a}"/><rect width="400" height="480" fill="url(#sky)"/>
      <g class="clouds">${cloud(30, 130, 1)}${cloud(270, 220, 0.8)}${cloud(150, 60, 0.6)}</g>
      <path d="M0,420 Q90,340 200,400 T400,370 V470 H0Z" fill="#9fdcae"/>
      ${building(stage)}
      <rect y="452" width="400" height="18" fill="#86cf93"/><rect y="466" width="400" height="460" fill="url(#soil)"/>
      <path d="M0,520 H400 M0,590 H400" stroke="#fff" stroke-width="3" opacity=".35"/>
      ${tree(14, 466, 1.1)}${tree(388, 466, 1.25)}</svg>`;
  }

  // 初詣の背景。夜明け前の富士山と鳥居。日の出は CSS の .sun を動かす
  function dawn() {
    const stars = Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 97) % 400}" cy="${(i * 53) % 300}" r="${i % 5 ? 1 : 2}" opacity="${0.4 + (i % 4) * 0.2}"/>`).join("");
    return `<svg class="dawn-front" viewBox="0 0 400 711" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <g class="stars" fill="#fff">${stars}</g>
      <path d="M-160,560 Q60,470 150,330 L176,322 L200,332 L226,320 L250,330 Q340,470 560,560Z" fill="#33437f"/>
      <path d="M150,330 L176,322 L200,332 L226,320 L250,330 Q262,350 276,372 L258,364 L244,384 L226,362 L206,390 L188,364 L168,384 L150,362 L126,368 Q140,348 150,330Z" fill="#e6ecff"/>
      <path d="M-100,540 Q100,480 220,530 T500,510 V760 H-100Z" fill="#1d2755"/>
      <g fill="#c9283f"><path d="M28,560 Q200,536 372,560 L368,580 Q200,560 32,580Z" fill="#8f1730"/><path d="M36,572 Q200,554 364,572 L362,588 Q200,572 38,588Z"/>
        <rect x="64" y="610" width="272" height="14"/><rect x="84" y="576" width="18" height="190"/><rect x="298" y="576" width="18" height="190"/><rect x="190" y="584" width="20" height="30" fill="#ffd34d"/></g></svg>`;
  }

  // ポチ袋。色は CSS の .pochi.r-N などで決める
  const pochi = (key) => `<div class="pochi r-${key}"><svg viewBox="0 0 130 170" aria-hidden="true">
      <path class="p-flap" d="M0,10 Q0,0 10,0 H120 Q130,0 130,10 V24 Q65,52 0,24Z"/>
      <g class="p-cord" fill="none" stroke-width="3.4"><path d="M0,104 H130 M0,110 H130"/><path d="M65,107 C38,78 26,94 34,104 C42,114 56,110 65,107 C92,78 104,94 96,104 C88,114 74,110 65,107Z"/><path d="M65,107 L46,134 M65,107 L84,134"/></g>
      <circle class="p-knot" cx="65" cy="107" r="6"/>
      <g class="p-flower" transform="translate(104,146)">${[0, 72, 144, 216, 288].map((r) => `<circle cx="0" cy="-8" r="6.5" transform="rotate(${r})"/>`).join("")}<circle r="4" fill="#ffe58a"/></g>
    </svg><span>お年玉</span></div>`;

  return { character, background, dawn, pochi };
})();
