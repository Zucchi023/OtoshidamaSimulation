// 画面の表示と進行
(() => {
  const $ = (id) => document.getElementById(id);
  const yen = (n) => n.toLocaleString("ja-JP");
  const statOf = Object.fromEntries(STATS.map((s) => [s.key, s]));
  const el = {};
  ["stage", "bg", "age", "school", "leftYears", "money", "radar", "chara", "fx", "stamina", "guide", "hand", "overlay", "modal", "banner"]
    .forEach((id) => (el[id] = $(id)));

  let g = null;
  let selected = -1;
  let busy = false;
  let endAsked = false; // スタミナが残ったまま▶を押したときの確認ずみ

  // ---------- 待ち時間（演出中にタップすると早送り） ----------
  let skipping = false;
  let wake = new Set();
  const wait = (ms) =>
    new Promise((done) => {
      if (skipping) return setTimeout(done, 15);
      const finish = () => { clearTimeout(timer); wake.delete(finish); done(); };
      const timer = setTimeout(finish, ms / CONFIG.speed);
      wake.add(finish);
    });
  function skip() { skipping = true; [...wake].forEach((f) => f()); }

  async function countUp(node, from, to, ms) {
    const steps = 24;
    for (let i = 1; i <= steps && !skipping; i++) {
      node.textContent = yen(Math.round(from + (to - from) * (1 - (1 - i / steps) ** 3)));
      await wait(ms / steps);
    }
    node.textContent = yen(to);
  }

  function replay(node, cls) {
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  }

  // ---------- 演出 ----------
  function burst(x, y, colors, count = 16) {
    for (let i = 0; i < count; i++) {
      const p = document.createElement("i");
      const a = Math.random() * Math.PI * 2, d = 12 + Math.random() * 26;
      p.className = i % 3 ? "spark" : "spark star";
      p.style.cssText = `left:${x}%;top:${y}%;--dx:${Math.cos(a) * d}cqw;--dy:${Math.sin(a) * d}cqw;background:${colors[i % colors.length]};animation-delay:${Math.random() * 0.12}s`;
      p.addEventListener("animationend", () => p.remove());
      el.fx.append(p);
    }
  }

  function confetti(parent, count = 40) {
    const colors = STATS.map((s) => s.color).concat("#ffc93c");
    const box = document.createElement("div");
    box.className = "confetti";
    for (let i = 0; i < count; i++)
      box.insertAdjacentHTML("beforeend", `<i style="left:${Math.random() * 100}%;background:${colors[i % colors.length]};animation-delay:${Math.random() * 0.8}s;animation-duration:${1.8 + Math.random() * 1.4}s"></i>`);
    parent.append(box);
    setTimeout(() => box.remove(), 4500);
  }

  function floatGains(up) {
    Object.entries(up).forEach(([k, v], i) => {
      const f = document.createElement("div");
      f.className = "gain";
      f.style.cssText = `--c:${statOf[k].color};top:${34 + i * 6}%;animation-delay:${i * 0.09}s`;
      f.innerHTML = `${statOf[k].name}<b>+${v}</b>`;
      f.addEventListener("animationend", () => f.remove());
      el.fx.append(f);
    });
  }

  // ---------- 行動選択の画面 ----------
  const chips = (up) =>
    Object.keys(up).length === 5
      ? `<span class="chip" style="--c:#3d4663">全能力+${Object.values(up)[0]}</span>`
      : Object.entries(up).map(([k, v]) => `<span class="chip" style="--c:${statOf[k].color}">${statOf[k].name}+${v}</span>`).join("");

  const hearts = (n) => `<span class="hearts" aria-label="スタミナ${n}">${"<i></i>".repeat(n)}</span>`;

  function cardHTML(slot, i) {
    const c = slot.card;
    const keys = Object.entries(c.up).sort((a, b) => b[1] - a[1]).map(([k]) => statOf[k].color);
    const reason = Logic.blockReason(g, slot);
    const cls = ["card", `t-${c.tier}`, i === selected ? "selected" : "", reason ? "blocked" : "", slot.used ? "used" : ""].join(" ");
    return `<button class="${cls}" data-i="${i}" style="--c1:${keys[0]};--c2:${keys[1] || keys[0]}" ${slot.used ? "disabled" : ""} aria-pressed="${i === selected}">
      <span class="pic"><span class="icon">${c.icon}</span><span class="tier">${c.tier}</span>${hearts(c.stamina)}</span>
      <span class="name">${c.name}</span>
      <span class="chips">${chips(c.up)}</span>
      ${slot.cost ? `<span class="cost ${slot.cost > g.money ? "short" : ""}">${yen(slot.cost)}円</span>` : ""}
      ${slot.used ? `<span class="done">済</span>` : ""}</button>`;
  }

  function guideText() {
    if (auto) return "オートで進行中";
    if (selected >= 0) return "もう一度タップで決定！";
    if (!Logic.canAct(g)) return "▶で年末へ進もう";
    if (endAsked) return "まだ行動できるよ。▶で年末へ";
    return "行動を選択してください";
  }

  function renderRadar() {
    let preview = null;
    if (selected >= 0) {
      preview = { ...g.stats };
      for (const [k, v] of Object.entries(g.hand[selected].card.up)) preview[k] += v;
    }
    el.radar.innerHTML = Charts.radar(g.stats, preview);
  }

  function renderHand(deal = false) {
    const finished = !Logic.canAct(g);
    el.hand.innerHTML =
      g.hand.map(cardHTML).join("") +
      `<button class="next ${finished ? "pulse" : ""}" id="btnNext" aria-label="年末へ進む"><svg viewBox="0 0 40 40"><path d="M12,7 L33,20 L12,33Z"/></svg><span>年末へ</span></button>`;
    el.hand.classList.toggle("deal", deal);
    el.guide.textContent = guideText();
  }

  function renderHud() {
    el.age.textContent = g.age;
    el.school.textContent = Logic.schoolOf(g.age);
    const left = CONFIG.endAge - g.age;
    el.leftYears.textContent = left ? `あと${left}年` : "最後の年";
    el.money.textContent = yen(g.money);
    el.stamina.innerHTML = `<span>スタミナ</span>` + Array.from({ length: CONFIG.maxStamina }, (_, i) => `<i class="${i < g.stamina ? "on" : ""}"></i>`).join("");
    el.stamina.setAttribute("aria-label", `残りスタミナ${g.stamina}`);
  }

  const setChara = (mood) => (el.chara.innerHTML = Art.character(Logic.stageOf(g.age), mood));

  function renderAll(deal) {
    renderHud();
    renderRadar();
    renderHand(deal);
    el.bg.innerHTML = Art.background(Logic.stageOf(g.age));
    setChara("normal");
    if (deal && g.hand.some((s) => s.card.tier === "SSR" || s.card.tier === "SR")) setTimeout(() => Sound.play("rare"), 350);
  }

  async function onCard(i) {
    if (busy) return;
    const slot = g.hand[i];
    endAsked = false;
    const reason = Logic.blockReason(g, slot);
    if (reason) {
      selected = -1;
      renderRadar();
      renderHand();
      el.guide.textContent = reason;
      replay(el.hand.children[i], "shake");
      Sound.play("deny");
      return;
    }
    if (selected !== i) {
      selected = i;
      Sound.play("select");
      renderRadar();
      renderHand();
      el.hand.children[i].focus({ preventScroll: true });
      return;
    }

    busy = true;
    skipping = false;
    const before = g.money;
    Logic.act(g, slot);
    selected = -1;
    const card = el.hand.children[i];
    card.classList.add("play-out");
    Sound.play(slot.card.tier);
    const colors = Object.keys(slot.card.up).map((k) => statOf[k].color).concat("#fff", "#ffd84d");
    burst(50, 45, colors, { N: 12, R: 20, SR: 32, SSR: 54 }[slot.card.tier]);
    if (slot.card.tier === "SSR") replay(el.stage, "flash");
    floatGains(slot.card.up);
    setChara("happy");
    replay(el.chara, "jump");
    renderHud();
    renderRadar();
    if (slot.cost) countUp(el.money, before, g.money, 400);
    await wait(650);
    renderHand();
    busy = false;
    setTimeout(() => { if (!busy) setChara("normal"); }, 500);
  }

  function onNext() {
    if (busy) return;
    if (Logic.canAct(g) && !endAsked) {
      endAsked = true;
      selected = -1;
      renderRadar();
      renderHand();
      Sound.play("tap");
      return;
    }
    endYear();
  }

  // ---------- オート ----------
  let auto = false;
  let autoRun = 0; // 入れ直したときに前のくり返しを止めるための番号
  const pause = (ms) => new Promise((done) => setTimeout(done, ms / CONFIG.speed));

  function setAuto(on) {
    if (auto === on) return;
    auto = on;
    $("btnAuto").setAttribute("aria-pressed", on);
    el.stage.classList.toggle("is-auto", on);
    if (!busy) el.guide.textContent = guideText();
    if (on) autoLoop(++autoRun);
  }

  async function autoLoop(run) {
    const { selectWait, stepWait, resultWait } = CONFIG.auto;
    const active = () => auto && run === autoRun;
    const ready = () => active() && !busy && el.modal.hidden; // 小窓を開いている間は待つ
    while (active()) {
      const btn = el.overlay.querySelector(".main-btn.show");
      if (btn) {
        await pause(resultWait);
        if (active() && btn.isConnected) btn.click();
        await pause(100);
      } else if (!ready()) {
        await pause(100);
      } else {
        const i = Logic.autoPick(g);
        if (i >= 0 && selected !== i) onCard(i);
        await pause(i >= 0 ? selectWait : stepWait);
        if (!ready()) continue;
        if (i < 0) endYear();
        else if (selected === i) {
          await onCard(i);
          await pause(stepWait);
        }
      }
    }
  }

  // ---------- 年末 ----------
  function openOverlay(cls, html) {
    skipping = false;
    el.overlay.className = `overlay ${cls}`;
    el.overlay.innerHTML = html;
    el.overlay.hidden = false;
  }
  const closeOverlay = () => { el.overlay.hidden = true; el.overlay.innerHTML = ""; };

  // ボタンが押されるまで待つ。出現直後の連打では反応しない。
  function pressed(btn) {
    return new Promise((done) => {
      btn.classList.add("show");
      const readyAt = performance.now() + 250;
      btn.addEventListener("click", function on(ev) {
        ev.stopPropagation();
        if (performance.now() < readyAt) return;
        btn.removeEventListener("click", on);
        Sound.play("tap");
        done();
      });
    });
  }

  function eventHTML(e) {
    const tags = [];
    if (e.bonus) tags.push(`<span class="tag ${e.bonus > 0 ? "plus" : "minus"}">お年玉 ${e.bonus > 0 ? "+" : "−"}${Math.round(Math.abs(e.bonus) * 100)}%</span>`);
    if (e.money) tags.push(`<span class="tag plus">+${yen(e.money)}円</span>`);
    if (e.up) tags.push(chips(e.up));
    return `<li class="event ${e.type}"><span class="e-icon">${e.icon}</span>
      <div><h3>${e.title}</h3><p>${e.text}</p><div class="chips">${tags.join("")}</div></div>
      ${e.grade ? `<b class="stamp g${e.level}">${e.grade}</b>` : ""}</li>`;
  }

  async function endYear() {
    busy = true;
    selected = -1;
    Sound.play("page");
    const events = Logic.yearEvents(g);
    openOverlay("events", `<header><small>${Logic.schoolOf(g.age)}</small><h2>${g.age}歳の1年間</h2></header><ol></ol><button class="main-btn">お年玉をもらいに行く</button>`);
    const list = el.overlay.querySelector("ol");
    await wait(300);
    for (const e of events) {
      list.insertAdjacentHTML("beforeend", eventHTML(e));
      list.lastElementChild.scrollIntoView({ block: "nearest" });
      Sound.play(e.type === "lucky" ? "rare" : e.type === "life" ? "page" : e.bonus > 0 ? "good" : e.bonus < 0 ? "bad" : "page");
      if (e.type === "lucky" || e.level === 0) confetti(el.overlay, 24);
      await wait(850);
    }
    renderHud();
    renderRadar();
    await pressed(el.overlay.querySelector(".main-btn"));
    await giftScene(events);
  }

  async function giftScene(events) {
    const before = g.money;
    const r = Logic.receiveGifts(g, events);
    const n = r.gifts.length;
    const cols = n <= 6 ? 3 : n <= 12 ? 4 : 5;
    openOverlay("gifts", `<div class="rays"></div>
      <header><h2>お年玉</h2><p>${n}人からもらった！</p></header>
      <div class="envelopes ${cols === 3 ? "big" : ""}" style="--cols:${cols}">${r.gifts.map((x) => `<div class="env ${x.gold ? "gold" : ""}"><div class="pochi"><span>お年玉</span></div><b>${yen(x.amount)}</b><small>${x.name}</small></div>`).join("")}</div>
      <div class="sum"><div class="sum-line"><span>合計</span><span><b id="sumBase">0</b>円</span></div>
        <div class="sum-line bonus"><span>1年の成果ボーナス</span><b>${r.bonus < 0 ? "−" : "+"}${Math.round(Math.abs(r.bonus) * 100)}%</b></div>
        <div class="sum-total"><b id="sumTotal">0</b>円</div></div>
      <button class="main-btn">${g.age < CONFIG.endAge ? "次の年へ" : "結果を見る"}</button>`);
    const sum = $("sumBase");
    const envs = el.overlay.querySelectorAll(".env");
    let acc = 0;
    await wait(350);
    for (let i = 0; i < n; i++) {
      envs[i].classList.add("open");
      envs[i].scrollIntoView({ block: "nearest" });
      acc += r.gifts[i].amount;
      sum.textContent = yen(acc);
      if (!skipping) Sound.play(r.gifts[i].gold ? "gold" : "coin");
      await wait(r.gifts[i].gold ? 520 : Math.min(300, 2800 / n));
    }
    await wait(250);
    el.overlay.querySelector(".bonus").classList.add("show");
    Sound.play(r.bonus < 0 ? "bad" : "good");
    await wait(550);
    el.overlay.querySelector(".sum-total").classList.add("show");
    Sound.play("total");
    confetti(el.overlay, 50);
    await countUp($("sumTotal"), r.base, r.total, 700);
    el.money.textContent = yen(before + r.total);
    await pressed(el.overlay.querySelector(".main-btn"));

    const oldStage = Logic.stageOf(g.age);
    if (!Logic.nextYear(g)) return resultScene();
    await newYear(Logic.stageOf(g.age) !== oldStage);
  }

  async function newYear(promoted) {
    endAsked = false;
    skipping = false;
    const label = ["", "小学生になった！", "中学生になった！", "高校生になった！"][Logic.stageOf(g.age)];
    el.banner.innerHTML = `<div><small>あけましておめでとう</small><strong>${g.age}<span>歳</span></strong><p>${promoted ? label : Logic.schoolOf(g.age)}</p></div>`;
    el.banner.classList.toggle("promoted", promoted);
    el.banner.hidden = false;
    Sound.play("year");
    if (promoted) confetti(el.banner, 50);
    closeOverlay();
    renderAll(false);
    await wait(promoted ? 1700 : 950);
    el.banner.hidden = true;
    renderAll(true);
    busy = false;
  }

  // ---------- 結果 ----------
  async function resultScene() {
    setAuto(false);
    $("btnAuto").hidden = true;
    const r = Logic.rankOf(g.money);
    openOverlay("result", `<header><small>18歳までの14年間</small><h2>けっか発表</h2></header>
      <div class="rank-row"><div class="rank-chara">${Art.character(3, "happy")}</div>
        <div><b class="rank">${r.rank}</b><p class="rank-title">${r.title}</p></div></div>
      <div class="final"><small>最終資産</small><div><b id="finalMoney">0</b>円</div></div>
      <div id="resultChart"></div>
      <dl><div><dt>もらったお年玉</dt><dd>${yen(g.received)}円</dd></div><div><dt>自分に使ったお金</dt><dd>${yen(g.spent)}円</dd></div>
        <div><dt>いちばん多かった年</dt><dd>${g.best.age}歳 ${yen(g.best.amount)}円</dd></div><div><dt>金のポチ袋</dt><dd>${g.gold}枚</dd></div></dl>
      <div class="stat-row">${STATS.map((s) => `<div style="--c:${s.color}"><span>${s.name}</span><b>${g.stats[s.key]}</b></div>`).join("")}</div>
      <button class="main-btn">もう一度あそぶ</button>`);
    Charts.assets($("resultChart"), g, 165);
    Sound.play("page");
    await countUp($("finalMoney"), 0, g.money, 1400);
    el.overlay.querySelector(".rank-row").classList.add("show");
    Sound.play("SSR");
    confetti(el.overlay, 70);
    await pressed(el.overlay.querySelector(".main-btn"));
    start();
  }

  // ---------- 小窓 ----------
  let modalFrom = null;
  function openModal(title, html) {
    modalFrom = document.activeElement;
    el.modal.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${title}"><header><h2>${title}</h2><button class="close" aria-label="閉じる">×</button></header><div class="sheet-body">${html}</div></div>`;
    el.modal.hidden = false;
    el.modal.querySelector(".close").focus({ preventScroll: true });
    Sound.play("tap");
  }
  function closeModal() {
    el.modal.hidden = true;
    if (modalFrom) modalFrom.focus({ preventScroll: true });
  }

  function openChart() {
    openModal("資産のうつりかわり", `<div id="assetChart"></div>${Charts.yearTable(g)}`);
    Charts.assets($("assetChart"), g);
  }
  function openHelp() {
    openModal("あそびかた", `<ol class="steps"><li>1年にスタミナは${CONFIG.maxStamina}つ。カードを選び、もう一度タップすると実行します。</li>
      <li>▶で年末へ。成績や大会の結果でお年玉が増減します。</li><li>お年玉をもらって次の年へ。18歳までにいくら貯まるかな？</li></ol>
      <ul class="roles">${STATS.map((s) => `<li><i style="background:${s.color}"></i><b>${s.name}</b>${s.role}</li>`).join("")}</ul>
      <p class="note">カードのレア度は N・R・SR・SSR の順に効果が高くなります。有料の行動は、年齢が上がると費用も上がります。残ったスタミナは次の年に持ち越せません。右下の Auto を押すと自動で進みます。カードか▶を押すと止まります。</p>`);
  }

  // ---------- 開始 ----------
  function start() {
    $("play").hidden = false;
    $("btnAuto").hidden = false;
    g = Logic.newGame();
    selected = -1;
    busy = false;
    endAsked = false;
    closeOverlay();
    renderAll(true);
  }

  function titleScene() {
    el.bg.innerHTML = Art.background(0);
    openOverlay("title", `<div class="logo"><small>ドーパミン育成シミュレーション</small><h1>お年玉<br>ドリーム</h1></div>
      <div class="title-charas">${[0, 1, 2, 3].map((s) => Art.character(s, s % 2 ? "normal" : "happy")).join("")}</div>
      <div class="title-foot"><p>5歳から18歳まで、自分をみがいて<br>お年玉をたくさん集めよう！</p>
      <button class="main-btn show" id="btnStart">はじめる</button><button class="sub-btn" id="btnTitleHelp">あそびかた</button></div>`);
    $("btnStart").addEventListener("click", () => { Sound.play("year"); start(); });
    $("btnTitleHelp").addEventListener("click", openHelp);
  }

  document.addEventListener("pointerdown", Sound.unlock);
  document.addEventListener("keydown", (ev) => {
    Sound.unlock();
    if (ev.key === "Escape" && !el.modal.hidden) closeModal();
  });
  el.hand.addEventListener("click", (ev) => {
    if (ev.target.closest("button")) setAuto(false); // 自分で操作したらオートを止める
    if (ev.target.closest("#btnNext")) return onNext();
    const card = ev.target.closest(".card");
    if (card) onCard(+card.dataset.i);
  });
  el.overlay.addEventListener("click", (ev) => { if (!ev.target.closest("button")) skip(); });
  el.banner.addEventListener("click", skip);
  el.modal.addEventListener("click", (ev) => { if (ev.target === el.modal || ev.target.closest(".close")) closeModal(); });
  $("btnAuto").addEventListener("click", () => { Sound.play("tap"); setAuto(!auto); });
  $("btnChart").addEventListener("click", openChart);
  $("btnHelp").addEventListener("click", openHelp);
  $("btnSound").addEventListener("click", (ev) => {
    const muted = Sound.toggle();
    ev.currentTarget.setAttribute("aria-pressed", muted);
    ev.currentTarget.firstElementChild.textContent = muted ? "🔇" : "🔊";
  });

  document.title = CONFIG.title;
  titleScene();
})();
