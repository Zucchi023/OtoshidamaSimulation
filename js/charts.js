// 能力の五角形グラフと、お小遣いの折れ線グラフ
const Charts = (() => {
  const yen = (n) => n.toLocaleString("ja-JP");

  // preview を渡すと、上がったあとの形を薄く重ねる
  function radar(stats, preview) {
    const C = 100, R = 52;
    const at = (i, r) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      return [C + Math.cos(a) * r, C + 4 + Math.sin(a) * r];
    };
    const ring = (f) => STATS.map((_, i) => at(i, R * f).map((n) => n.toFixed(1)).join(",")).join(" ");
    const top = Math.max(...STATS.map((s) => Math.max(stats[s.key], preview ? preview[s.key] : 0)));
    const max = Math.max(50, Math.ceil(top / 50) * 50);
    const shape = (v) => STATS.map((s, i) => at(i, R * Math.max(0.04, v[s.key] / max)).map((n) => n.toFixed(1)).join(",")).join(" ");
    const labels = STATS.map((s, i) => {
      const [x, y] = [[100, 22], [174, 76], [146, 176], [54, 176], [24, 76]][i];
      const up = preview && preview[s.key] > stats[s.key];
      return `<text x="${x}" y="${y}" class="r-name">${s.name}</text><circle cx="${x - s.name.length * 6 - 6}" cy="${y - 4.5}" r="4" fill="${s.color}"/>
        <text x="${x}" y="${y + 17}" class="r-val ${up ? "up" : ""}">${up ? preview[s.key] : stats[s.key]}</text>`;
    }).join("");
    const desc = STATS.map((s) => `${s.name}${stats[s.key]}`).join("、");
    return `<svg viewBox="0 0 200 200" role="img" aria-label="能力 ${desc}">
      <polygon points="${ring(1)}" class="r-bg"/>${[0.75, 0.5, 0.25].map((f) => `<polygon points="${ring(f)}" class="r-ring"/>`).join("")}
      ${preview ? `<polygon points="${shape(preview)}" class="r-preview"/>` : ""}
      <polygon points="${shape(stats)}" class="r-shape"/>${labels}</svg>`;
  }

  function niceStep(max) {
    const raw = max / 4;
    const p = 10 ** Math.floor(Math.log10(raw));
    return [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw);
  }
  const short = (n) => (n >= 10000 ? `${+(n / 10000).toFixed(2)}万` : yen(n));

  // 横の位置。その年の出入りを等しい間隔でならべる
  function positions(g) {
    const total = {}, seen = {};
    g.history.slice(1).forEach((p) => (total[p.age] = (total[p.age] || 0) + 1));
    return g.history.map((p, i) => {
      if (!i) return p.age;
      const n = (seen[p.age] = (seen[p.age] || 0) + 1);
      const finished = g.years.some((y) => y.age === p.age);
      return p.age + n / (finished ? total[p.age] : Math.max(18, total[p.age] + 1));
    });
  }

  function allowance(el, g, H = 230) {
    const W = 360, L = 46, Rt = 12, T = 22, B = 34;
    const x0 = CONFIG.startAge, x1 = CONFIG.endAge + 1;
    const peak = Math.max(...g.history.map((p) => p.money), 1000);
    const step = niceStep(peak);
    const max = Math.ceil(peak / step) * step;
    const X = (v) => L + ((v - x0) / (x1 - x0)) * (W - L - Rt);
    const Y = (v) => H - B - (v / max) * (H - T - B);
    const pts = positions(g).map((x, i) => [X(x), Y(g.history[i].money)]);
    const line = pts.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" L");
    const last = pts[pts.length - 1];
    let grid = "";
    for (let v = 0; v <= max + 1; v += step)
      grid += `<path d="M${L},${Y(v)} H${W - Rt}" class="${v ? "c-grid" : "c-axis"}"/><text x="${L - 6}" y="${Y(v) + 4}" class="c-tick end">${short(v)}</text>`;
    for (let a = x0; a < x1; a++)
      grid += `<path d="M${X(a)},${Y(0)} v4" class="c-axis"/><text x="${X(a)}" y="${H - B + 16}" class="c-tick mid">${a}</text>`;
    el.innerHTML = `<div class="chart-box"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="年齢ごとのお小遣いの推移。現在${yen(g.money)}円">
        <text x="4" y="12" class="c-tick">お小遣い（円）</text><text x="${W - Rt}" y="${H - 4}" class="c-tick end">年齢（歳）</text>${grid}
        <path d="M${line} L${last[0]},${Y(0)} L${pts[0][0]},${Y(0)}Z" class="c-area"/><path d="M${line}" class="c-line"/>
        <circle cx="${last[0]}" cy="${last[1]}" r="4.5" class="c-dot"/>
        <g class="c-hover" visibility="hidden"><path class="c-cross"/><circle r="4.5" class="c-dot"/></g></svg>
      <div class="c-tip" hidden></div></div>`;

    const svg = el.querySelector("svg"), tip = el.querySelector(".c-tip"), hover = el.querySelector(".c-hover");
    const move = (ev) => {
      const box = svg.getBoundingClientRect();
      const mx = ((ev.clientX - box.left) / box.width) * W, my = ((ev.clientY - box.top) / box.height) * H;
      let best = 0, dist = Infinity;
      pts.forEach(([x, y], i) => {
        const d = Math.abs(x - mx) * 5 + Math.abs(y - my); // 横の近さを優先する
        if (d < dist) { dist = d; best = i; }
      });
      const [x, y] = pts[best], p = g.history[best];
      hover.setAttribute("visibility", "visible");
      hover.querySelector("path").setAttribute("d", `M${x},${T} V${H - B}`);
      hover.querySelector("circle").setAttribute("cx", x);
      hover.querySelector("circle").setAttribute("cy", y);
      tip.hidden = false;
      tip.innerHTML = `${p.label}<b>${yen(p.money)}円</b>`;
      tip.style.left = `${Math.min(76, Math.max(24, (x / W) * 100))}%`;
      tip.style.top = `${(y / H) * 100}%`;
      tip.classList.toggle("below", y < 80);
    };
    svg.addEventListener("pointermove", move);
    svg.addEventListener("pointerdown", move);
    svg.addEventListener("pointerleave", () => { hover.setAttribute("visibility", "hidden"); tip.hidden = true; });
  }

  function yearTable(g) {
    if (!g.years.length) return `<p class="empty">年末になると、1年ごとの記録がここに並びます。</p>`;
    const rows = g.years.map((y) => `<tr><th scope="row">${y.age}歳</th><td>${yen(y.earned)}</td><td>${yen(y.spent)}</td><td>${yen(y.money)}</td><td>${yen(y.gift)}</td></tr>`).join("");
    return `<div class="table-box"><table><thead><tr><th>年齢</th><th>もらった</th><th>使った</th><th>残り</th><th>お年玉</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  return { radar, allowance, yearTable };
})();
