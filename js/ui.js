// 画面の表示と進行
(() => {
  const $ = (id) => document.getElementById(id);
  const yen = (n) => n.toLocaleString("ja-JP");
  const signed = (n) => `${n < 0 ? "−" : "+"}${yen(Math.abs(n))}円`;
  const percent = (f) => `${f < 0 ? "−" : "+"}${Math.round(Math.abs(f) * 100)}%`;
  const statOf = Object.fromEntries(STATS.map((s) => [s.key, s]));
  const el = {};
  ["stage", "bg", "age", "school", "leftYears", "moneyTile", "money", "received", "radar", "owned", "shopCount", "chara", "fx", "stamina", "guide", "hand", "overlay", "modal", "banner"]
    .forEach((id) => (el[id] = $(id)));

  let g = null;
  let selected = -1;
  let busy = false;
  let endAsked = false; // スタミナが残ったまま▶を押したときの確認ずみ

  // ---------- 待ち時間（演出中にタップすると早送り） ----------
  let skipping = false;
  let fast = false; // 高速オート中
  const speed = () => CONFIG.speed * (fast ? CONFIG.fastSpeed : 1);
  const later = (fn, ms) => setTimeout(fn, ms / speed());
  let wake = new Set();
  const wait = (ms) =>
    new Promise((done) => {
      if (skipping) return setTimeout(done, 15);
      const finish = () => { clearTimeout(timer); wake.delete(finish); done(); };
      const timer = later(finish, ms);
      wake.add(finish);
    });
  function skip() { skipping = true; [...wake].forEach((f) => f()); }

  async function countUp(node, from, to, ms) {
    const steps = Math.ceil(24 / speed());
    const run = (node.countRun = (node.countRun || 0) + 1); // 続けて呼ばれたら、前の数え上げはやめる
    for (let i = 1; i <= steps && !skipping && node.countRun === run; i++) {
      node.textContent = yen(Math.round(from + (to - from) * (1 - (1 - i / steps) ** 3)));
      await wait(ms / steps);
    }
    if (node.countRun === run) node.textContent = yen(to);
  }

  function replay(node, cls) {
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  }

  // ---------- 演出 ----------
  // ひかえめ: 動きを止める。最初は端末の「アニメーションを減らす」設定に合わせ、選んだものは次も使う
  let calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  try { calm = JSON.parse(localStorage.getItem("calm")) ?? calm; } catch { /* 保存できない環境では毎回初期値 */ }
  el.stage.classList.toggle("calm", calm);
  const calmLabel = () => `✨ 演出：${calm ? "ひかえめ" : "全部"}`;
  function toggleCalm(ev) {
    calm = !calm;
    el.stage.classList.toggle("calm", calm);
    try { localStorage.setItem("calm", calm); } catch { /* 保存できなくても遊べる */ }
    ev.currentTarget.textContent = calmLabel();
    Sound.play("tap");
  }

  // 高速オート中は、CSSの動きも同じ倍率で速くする。ずっと動き続けるもの（後光など）はそのまま
  function hurryAnimations() {
    if (!fast) return;
    for (const a of el.stage.getAnimations({ subtree: true }))
      if (a.playbackRate !== speed() && a.effect.getTiming().iterations !== Infinity) a.playbackRate = speed();
    requestAnimationFrame(hurryAnimations);
  }

  const rand = (min, max) => min + Math.random() * (max - min);

  // inward: 外から中心へ吸いこまれる
  function burst(parent, x, y, colors, count = 16, inward = false) {
    for (let i = 0; i < count; i++) {
      const p = document.createElement("i");
      const a = rand(0, Math.PI * 2), d = inward ? rand(40, 70) : rand(12, 38);
      p.className = `spark ${i % 3 ? "" : "star"} ${inward ? "inward" : ""}`;
      p.style.cssText = `left:${x}%;top:${y}%;--dx:${Math.cos(a) * d}cqw;--dy:${Math.sin(a) * d}cqw;background:${colors[i % colors.length]};animation-delay:${rand(0, 0.12)}s`;
      p.addEventListener("animationend", () => p.remove());
      parent.append(p);
    }
  }

  function confetti(parent, count = 40) {
    const colors = STATS.map((s) => s.color).concat("#ffc93c");
    const box = document.createElement("div");
    box.className = "confetti";
    for (let i = 0; i < count; i++)
      box.insertAdjacentHTML("beforeend", `<i style="left:${rand(0, 100)}%;background:${colors[i % colors.length]};animation-delay:${rand(0, 0.8)}s;animation-duration:${rand(1.8, 3.2)}s"></i>`);
    parent.append(box);
    setTimeout(() => box.remove(), 4500);
  }

  function float(cls, css, html) {
    const f = document.createElement("div");
    f.className = cls;
    f.style.cssText = css;
    f.innerHTML = html;
    f.addEventListener("animationend", () => f.remove());
    el.fx.append(f);
  }

  const floatGains = (up) =>
    Object.entries(up).forEach(([k, v], i) =>
      float("gain", `--c:${statOf[k].color};top:${34 + i * 6}%;animation-delay:${i * 0.09}s`, `${statOf[k].name}<b>${v < 0 ? "−" : "+"}${Math.abs(v)}</b>`));

  // お小遣いの出入り。list は [金額, 名前] の一覧で、順に表示する
  let shownMoney = 0;
  function moneyFx(list) {
    const items = list.filter(([n]) => n);
    if (!items.length) return;
    const row = el.fx.querySelectorAll(".money-pop").length; // 前の表示が残っていれば、その下に出す
    items.forEach(([n, label], i) =>
      float(`money-pop ${n < 0 ? "minus" : ""}`, `top:${15 + ((row + i) % 5) * 5.5}%;animation-delay:${i * 0.22}s`, `<small>${label}</small>${signed(n)}`));
    replay(el.moneyTile, items[items.length - 1][0] < 0 ? "lose" : "win");
    countUp(el.money, shownMoney, g.money, 450);
    shownMoney = g.money;
  }

  // ---------- 行動選択の画面 ----------
  const chips = (up) => {
    const list = Object.entries(up);
    if (list.length === 5 && list.every(([, v]) => v === list[0][1])) return `<span class="chip" style="--c:#3d4663">全能力+${list[0][1]}</span>`;
    return list.map(([k, v]) => `<span class="chip" style="--c:${statOf[k].color}">${statOf[k].name}${v < 0 ? "−" : "+"}${Math.abs(v)}</span>`).join("");
  };

  // お店の品物・選択肢・出来事の効果
  function effects(x) {
    const tag = (text, cls = "plus") => `<span class="tag ${cls}">${text}</span>`;
    return [
      x.money ? tag(signed(x.money), x.money < 0 ? "minus" : "money") : "",
      x.up ? chips(x.up) : "",
      x.stamina ? tag(`スタミナ+${x.stamina}`, "green") : "",
      x.gift || x.bonus ? tag(`今年のお年玉${percent(x.gift || x.bonus)}`, (x.gift || x.bonus) < 0 ? "minus" : "plus") : "",
      x.luck ? tag(`当たり袋の確率${percent(x.luck)}`, "luck") : "",
      x.study ? tag("今年の成績アップ") : "",
      x.sport ? tag("今年の大会アップ") : "",
    ].join("");
  }

  const hearts = (n) => `<span class="hearts" aria-label="スタミナ${n}">${"<i></i>".repeat(n)}</span>`;

  function cardHTML(slot, i) {
    const c = slot.card;
    const up = slot.up || Logic.gainOf(g, c);
    const keys = Object.entries(up).sort((a, b) => b[1] - a[1]).map(([k]) => statOf[k].color);
    const cls = ["card", `t-${c.tier}`, i === selected ? "selected" : "", Logic.blockReason(g, slot) ? "blocked" : "", slot.used ? "used" : ""].join(" ");
    const price = slot.earn ? `<span class="cost earn">+${yen(slot.earn)}円</span>`
      : slot.cost ? `<span class="cost ${slot.cost > g.money ? "short" : ""}">−${yen(slot.cost)}円</span>` : "";
    return `<button class="${cls}" data-i="${i}" style="--c1:${keys[0]};--c2:${keys[1] || keys[0]}" ${slot.used ? "disabled" : ""} aria-pressed="${i === selected}">
      <span class="pic"><span class="icon">${c.icon}</span><span class="tier">${c.tier}</span>${hearts(c.stamina)}</span>
      <span class="name">${c.name}</span>
      <span class="chips">${chips(up)}</span>${price}
      ${slot.used ? `<span class="done">済</span>` : ""}</button>`;
  }

  function guideText() {
    if (auto) return fast ? "高速オートで進行中" : "オートで進行中";
    if (selected >= 0) return "もう一度タップで決定！";
    if (!Logic.canAct(g)) return g.stamina ? "お店か▶を選ぼう" : "▶で年末へ進もう";
    if (endAsked) return "まだ行動できるよ。▶で年末へ";
    return g.age === CONFIG.endAge ? "最後の年！使い切ろう" : "行動を選択してください";
  }

  function renderRadar() {
    let preview = null;
    if (selected >= 0) {
      preview = { ...g.stats };
      for (const [k, v] of Object.entries(Logic.gainOf(g, g.hand[selected].card))) preview[k] += v;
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
    $("btnReroll").innerHTML = `<span>🔄</span>引き直し <b>−${yen(Logic.rerollCost(g))}円</b>`;
    $("btnReroll").classList.toggle("off", !Logic.canReroll(g));
  }

  // money: お小遣いの表示も今の値にそろえる（数え上げの演出をするときは false）
  function renderHud(money = true) {
    el.age.textContent = g.age;
    el.school.textContent = Logic.schoolOf(g.age);
    const left = CONFIG.endAge - g.age;
    el.leftYears.textContent = left ? `あと${left}年` : "最後の年";
    if (money) {
      el.money.countRun = (el.money.countRun || 0) + 1;
      el.money.textContent = yen((shownMoney = g.money));
    }
    el.received.textContent = yen(g.received);
    el.stamina.innerHTML = `<span>スタミナ</span>` + Array.from({ length: g.staminaMax }, (_, i) => `<i class="${i < g.stamina ? "on" : ""}"></i>`).join("");
    el.stamina.setAttribute("aria-label", `残りスタミナ${g.stamina}`);
    const n = Logic.buyable(g);
    el.shopCount.hidden = !n;
    el.shopCount.textContent = n;
    el.owned.innerHTML = GEAR.filter((x) => g.gear[x.id]).map((x) => `<span title="${x.name} Lv.${g.gear[x.id]}">${x.icon}<b>${g.gear[x.id]}</b></span>`).join("");
  }

  const setChara = (mood) => (el.chara.innerHTML = Art.character(Logic.stageOf(g.age), mood));

  function renderAll(deal) {
    renderHud();
    renderRadar();
    renderHand(deal);
    el.bg.innerHTML = Art.background(Logic.stageOf(g.age));
    setChara("normal");
    if (deal) dealSound();
  }
  function dealSound() {
    if (g.hand.some((s) => !s.used && (s.card.tier === "SSR" || s.card.tier === "SR"))) later(() => Sound.play("rare"), 350);
  }

  // 年の初め: お小遣いをもらって行動を選べるようにする
  function beginYear() {
    renderAll(true);
    const amount = Logic.yearAllowance(g);
    renderHud(false);
    renderHand(true);
    moneyFx([[amount, "年の初めのお小遣い"]]);
    Sound.play("coin");
    busy = false;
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
    const { up, allowance } = Logic.act(g, slot);
    selected = -1;
    el.hand.children[i].classList.add("play-out");
    Sound.play(slot.card.tier);
    const colors = Object.keys(up).map((k) => statOf[k].color).concat("#fff", "#ffd84d");
    burst(el.fx, 50, 45, colors, { N: 12, R: 20, SR: 32, SSR: 54 }[slot.card.tier]);
    if (slot.card.tier === "SSR") replay(el.stage, "flash");
    floatGains(up);
    setChara("happy");
    replay(el.chara, "jump");
    renderHud(false);
    renderRadar();
    moneyFx([[-slot.cost, "支払い"], [slot.earn, "かせいだ！"], [allowance, "お小遣い"]]);
    later(() => Sound.play("coin"), 350);
    await wait(slot.cost || slot.earn ? 850 : 700);

    const event = Logic.happening(g);
    if (event) await happenScene(event);
    renderHand();
    busy = false;
    later(() => { if (!busy) setChara("normal"); }, 500);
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

  function onReroll() {
    if (busy) return;
    const cost = Logic.rerollCost(g);
    selected = -1;
    endAsked = false;
    if (!Logic.reroll(g)) {
      renderRadar();
      renderHand();
      el.guide.textContent = g.stamina ? "お小遣いが足りない" : "スタミナがない";
      replay($("btnReroll"), "shake");
      Sound.play("deny");
      return;
    }
    Sound.play("page");
    renderHud(false);
    renderRadar();
    renderHand(true);
    moneyFx([[-cost, "カードの引き直し"]]);
    dealSound();
  }

  // ---------- ばったりイベント ----------
  async function happenScene(event) {
    Sound.play("happen");
    openOverlay("happen", `<div class="happen-card"><small>ばったりイベント！</small><span class="h-icon">${event.icon}</span><h2>${event.title}</h2><p>${event.text}</p>
      <div class="choices">${event.choices.map((c) => `<button class="choice" ${c.cost > g.money ? "disabled" : ""}><span class="c-head"><b>${c.label}</b>${c.cost ? `<em>−${yen(c.cost)}円</em>` : `<em class="free">無料</em>`}</span>
        <span class="chips">${c.risk ? `<span class="tag luck">うまくいけば</span>` : ""}${effects(c)}</span></button>`).join("")}</div></div>`);
    const i = await tapped([...el.overlay.querySelectorAll(".choice")], Logic.autoChoice(g, event));
    const choice = event.choices[i];
    const r = Logic.choose(g, event, choice);
    el.overlay.querySelector(".happen-card").innerHTML = `<small>${choice.label}</small><span class="h-icon ${r.won ? "won" : ""}">${r.won ? "🎉" : r.failed ? "💦" : event.icon}</span>
      <h2>${r.won ? "大成功！" : r.failed ? "ざんねん…" : event.title}</h2><p>${r.text}</p><div class="chips">${effects(r)}</div><button class="main-btn">つぎへ</button>`;
    Sound.play(r.won ? "SR" : r.failed ? "bad" : "good");
    if (r.won) confetti(el.overlay, 30);
    if (r.up) renderRadar();
    renderHud(false);
    moneyFx([[-choice.cost, "支払い"], [r.money, "もらった！"]]);
    await pressed(el.overlay.querySelector(".main-btn"));
    closeOverlay();
  }

  // ---------- お店 ----------
  function shopHTML() {
    const row = (attr, icon, name, info, cost, state) => {
      const off = state || cost > g.money;
      return `<li class="goods ${state ? "sold" : ""}"><span class="g-icon">${icon}</span><div><h4>${name}</h4><div class="chips">${info}</div></div>
        <button class="buy" ${attr} ${off ? "disabled" : ""}>${state || `${yen(cost)}円`}</button></li>`;
    };
    const gear = GEAR.map((x) => {
      const lv = g.gear[x.id];
      const step = x.allowance || x.luck || Object.values(x.boost)[0];
      const pips = `<i class="pips" aria-label="レベル${lv}">${CONFIG.gearPrice.map((_, i) => `<i class="${i < lv ? "on" : ""}"></i>`).join("")}</i>`;
      const cost = Logic.gearCost(g, x);
      const info = `<span class="tag plus">${x.text} +${Math.round(step * lv * 100)}%${cost === null ? "" : ` → +${Math.round(step * (lv + 1) * 100)}%`}</span>`;
      return row(`data-gear="${x.id}"`, x.icon, x.name + pips, info, cost, cost === null ? "最大" : "");
    }).join("");
    const items = g.shop.map((s, i) => row(`data-item="${i}"`, s.item.icon, s.item.name, effects(s.item), s.cost, s.used ? "済" : "")).join("");
    return `<div class="purse"><span class="yen">¥</span>お小遣い <b>${yen(g.money)}</b>円</div>
      <h3>今年の品 <small>毎年入れかわる</small></h3><ul>${items}</ul><h3>持ち物 <small>ずっと効く。早く買うほど安い</small></h3><ul>${gear}</ul>`;
  }

  // 買う。{ gear } か { slot }
  function buy({ gear, slot }) {
    const before = g.money;
    if (!(gear ? Logic.buyGear(g, gear) : Logic.buyItem(g, slot))) return Sound.play("deny");
    Sound.play("buy");
    const up = slot && slot.item.up;
    endAsked = false;
    renderHud(false);
    renderRadar();
    renderHand();
    moneyFx([[g.money - before, gear ? `${gear.name} Lv.${g.gear[gear.id]}` : slot.item.name]]);
    if (up && el.modal.hidden) floatGains(up);
  }

  function openShop() {
    if (busy) return;
    selected = -1;
    renderRadar();
    renderHand();
    openModal("お店", shopHTML(), "shop");
    const body = el.modal.querySelector(".sheet-body");
    body.addEventListener("click", (ev) => {
      const btn = ev.target.closest(".buy");
      if (!btn || btn.disabled) return;
      const { gear, item } = btn.dataset;
      const key = gear ? `[data-gear="${gear}"]` : `[data-item="${item}"]`;
      buy(gear ? { gear: GEAR.find((x) => x.id === gear) } : { slot: g.shop[item] });
      body.innerHTML = shopHTML();
      const after = body.querySelector(key);
      after.closest(".goods").classList.add("bought");
      (after.disabled ? el.modal.querySelector(".close") : after).focus({ preventScroll: true });
    });
  }

  // ---------- オート ----------
  let auto = false;
  let autoRun = 0; // 入れ直したときに前のくり返しを止めるための番号
  let autoTap = null; // ボタン待ちの画面で、オートが代わりに押す処理
  const pause = (ms) => new Promise((done) => later(done, ms));

  function setAuto(on, hurry = false) {
    if (auto === on && fast === hurry) return;
    auto = on;
    if (fast !== hurry) {
      fast = hurry;
      Sound.setGap(fast ? 150 : 0);
      if (fast) {
        [...wake].forEach((f) => f()); // ふつうの速さで待っている途中なら、すぐ次へ進む
        hurryAnimations();
      }
    }
    $("btnAuto").setAttribute("aria-pressed", on && !fast);
    $("btnFast").setAttribute("aria-pressed", fast);
    el.stage.classList.toggle("is-auto", on);
    if (!busy) el.guide.textContent = guideText();
    if (on) autoLoop(++autoRun);
  }

  async function autoLoop(run) {
    const { selectWait, stepWait, resultWait } = CONFIG.auto;
    const active = () => auto && run === autoRun;
    const ready = () => active() && !busy && el.modal.hidden; // 小窓を開いている間は待つ
    while (active()) {
      if (autoTap) {
        const tap = autoTap;
        await pause(resultWait);
        if (active() && el.modal.hidden && autoTap === tap) tap();
        await pause(100);
      } else if (!ready()) {
        await pause(100);
      } else {
        const goods = Logic.autoShop(g);
        if (goods) {
          selected = -1;
          buy(goods);
          await pause(stepWait);
          continue;
        }
        const i = Logic.autoPick(g);
        if (i >= 0 && selected !== i) onCard(i);
        await pause(i >= 0 ? selectWait : stepWait);
        if (!ready()) continue;
        if (i < 0) endYear();
        else if (selected === i) {
          onCard(i); // 途中でばったりイベントが開くことがあるので、終わりを待たずにくり返しへ戻る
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

  // どれかのボタンが押されるまで待ち、その番号を返す。出現直後の連打では反応しない。
  // autoIndex: オートのときに押すボタン
  function tapped(buttons, autoIndex = 0) {
    return new Promise((done) => {
      const readyAt = performance.now() + 250;
      const pick = (i) => {
        buttons.forEach((b) => (b.onclick = null));
        if (autoTap === tap) autoTap = null;
        Sound.play("tap");
        done(i);
      };
      const tap = () => pick(autoIndex);
      autoTap = tap;
      buttons.forEach((btn, i) => {
        btn.classList.add("show");
        btn.onclick = (ev) => {
          ev.stopPropagation();
          if (performance.now() >= readyAt) pick(i);
        };
      });
    });
  }
  const pressed = (btn) => tapped([btn]);

  function eventHTML(e) {
    return `<li class="event ${e.type} ${e.money < 0 ? "loss" : ""}"><span class="e-icon">${e.icon}</span>
      <div><h3>${e.title}</h3><p>${e.text}</p><div class="chips">${effects(e)}</div></div>
      ${e.grade ? `<b class="stamp g${e.level}">${e.grade}</b>` : ""}</li>`;
  }
  const eventSound = (e) => {
    if (e.type === "lucky") return "rare";
    if (e.type === "grade") return e.bonus > 0 ? "good" : e.bonus < 0 ? "bad" : "page";
    return e.money > 0 ? "coin" : e.money < 0 ? "pay" : "page";
  };

  async function endYear() {
    busy = true;
    selected = -1;
    Sound.play("page");
    const events = Logic.yearEvents(g);
    openOverlay("events", `<header><small>${Logic.schoolOf(g.age)}</small><h2>${g.age}歳の1年間</h2></header><ol></ol><button class="main-btn">初詣へ行く</button>`);
    const list = el.overlay.querySelector("ol");
    await wait(300);
    for (const e of events) {
      list.insertAdjacentHTML("beforeend", eventHTML(e));
      list.lastElementChild.scrollIntoView({ block: "nearest" });
      Sound.play(eventSound(e));
      if (e.type === "lucky" || e.level === 0) confetti(el.overlay, 24);
      await wait(800);
    }
    renderHud();
    renderRadar();
    await pressed(el.overlay.querySelector(".main-btn"));
    await shrineScene(events);
  }

  // ---------- 初詣とお年玉（ガチャ） ----------
  const envOf = Object.fromEntries(CONFIG.envelopes.map((e) => [e.key, e]));
  const RANKS = [...CONFIG.envelopes].reverse().map((e) => e.key); // ふつう → 虹
  const GLOW = {
    N: ["#fff", "#ffd9c2"], R: ["#fff", "#a9d3ff", "#dbe6ff"], SR: ["#fff", "#ffd84d", "#ffab1f"],
    SSR: ["#ff5fa2", "#ffc93c", "#5fe0a0", "#4db8ff", "#b07bff", "#fff"],
  };

  // 溜めの段階。だんだん上がるときと、最後に一気に上がるときがある
  function chargePlan(best) {
    const top = RANKS.indexOf(best);
    const climb = Array.from({ length: top + 1 }, (_, i) => RANKS[i]);
    while (climb.length < 3) climb.unshift(RANKS[0]);
    if (top >= 2 && Math.random() < 0.35) return climb.map((_, i) => (i === climb.length - 1 ? best : RANKS[0]));
    return climb;
  }

  async function shrineScene(events) {
    const offers = Logic.offeringsOf(g);
    openOverlay("shrine", `<div class="sun"></div>${Art.dawn()}<header><small>${g.age}歳の</small><h2>初詣</h2><p>お賽銭をえらぼう</p></header>
      <div class="offers">${offers.map((o) => `<button class="offer" ${o.cost > g.money ? "disabled" : ""}><span>${o.icon}</span><b>${o.name}</b><em>−${yen(o.cost)}円</em><small>${o.text}</small></button>`).join("")}</div>
      <div class="purse"><span class="yen">¥</span>お小遣い <b>${yen(g.money)}</b>円</div>`);
    const i = await tapped([...el.overlay.querySelectorAll(".offer")], Logic.autoOffer(g));
    Logic.offer(g, offers[i]);
    Sound.play("bell");
    const r = Logic.receiveGifts(g, events, offers[i]);

    // ポチ袋がおりてくる
    skipping = false;
    const head = el.overlay.querySelector("header");
    head.innerHTML = `<h2>お年玉</h2><p>${r.gifts.length}人からとどいた！</p>`;
    el.overlay.querySelector(".purse").remove();
    el.overlay.querySelector(".offers").outerHTML = `<div class="gacha" data-r="N"><div class="aura"></div><button class="hero" aria-label="お年玉を開ける">${Art.pochi("N")}</button></div><button class="main-btn">タップで開封！</button>`;
    const gacha = el.overlay.querySelector(".gacha");
    const hero = gacha.querySelector(".hero");
    await wait(650);
    await tapped([hero, el.overlay.querySelector(".main-btn")]);
    el.overlay.querySelector(".main-btn").classList.remove("show");
    head.classList.add("gone");

    // 溜め: ゆれるたびに光の色が上がっていく
    skipping = false;
    const plan = chargePlan(r.best.key);
    for (let n = 0; n < plan.length; n++) {
      const key = plan[n];
      const raised = key !== gacha.dataset.r;
      gacha.dataset.r = key;
      hero.innerHTML = Art.pochi(key);
      hero.style.setProperty("--power", n + 1);
      replay(hero, "charge");
      if (raised) replay(gacha, "raised");
      burst(gacha, 50, 50, GLOW[key], 14 + n * 6, true);
      if (!skipping) Sound.play(`charge${raised ? Math.max(3, n + 1) : n + 1}`);
      await wait(n === plan.length - 1 ? 900 : 620);
    }

    // 日の出とともに開封
    el.overlay.classList.add("sunrise", `sun-${r.best.key}`);
    hero.classList.add("burst-open");
    Sound.play("open");
    burst(gacha, 50, 50, GLOW[r.best.key], 60);
    await wait(r.best.key === "SSR" ? 1500 : 950);
    await giftScene(r);
  }

  // 金と虹は1枚ずつ大きく見せる
  async function cutIn(gift) {
    const { key, name, call, times } = gift.env;
    const box = document.createElement("div");
    box.className = `cutin c-${key}`;
    box.innerHTML = `<div class="beams"></div><p class="call">${call}</p>${Art.pochi(key)}<p class="stars">${"★".repeat(RANKS.indexOf(key) + 1)}</p>
      <p class="from">${gift.name}から<small>${name}（${times}倍）</small></p><p class="amount"><b>0</b>円</p>`;
    el.overlay.append(box);
    Sound.play(key === "SSR" ? "rainbow" : "gold");
    burst(box, 50, 42, GLOW[key], key === "SSR" ? 70 : 34);
    if (key === "SSR") confetti(box, 60);
    await wait(key === "SSR" ? 700 : 350);
    await countUp(box.querySelector(".amount b"), 0, gift.amount, key === "SSR" ? 900 : 500);
    await wait(key === "SSR" ? 1300 : 650);
    box.remove();
  }

  async function giftScene(r) {
    const n = r.gifts.length;
    const cols = n <= 6 ? 3 : n <= 12 ? 4 : n <= 20 ? 5 : 6;
    openOverlay(`gifts best-${r.best.key}`, `<div class="rays"></div><div class="white-out"></div>
      <header><h2>お年玉</h2><p>${n}人からもらった！</p></header>
      <div class="envelopes cols-${cols}" style="--cols:${cols}">${r.gifts.map((x, i) => `<div class="env e-${x.env.key}" style="--i:${i}"><div class="flip">${Art.pochi(x.env.key)}<div class="cover"></div></div><b>${yen(x.amount)}</b><small>${x.name}</small></div>`).join("")}</div>
      <div class="sum"><div class="sum-line"><span>合計</span><span><b id="sumBase">0</b>円</span></div>
        <div class="sum-line bonus"><span>1年の成果ボーナス</span><b>${percent(r.bonus)}</b></div>
        <div class="sum-total"><b id="sumTotal">0</b>円</div>
        <div class="sum-share">このうち ${yen(r.share)}円がお小遣いに！</div></div>
      <button class="main-btn">${g.age < CONFIG.endAge ? "次の年へ" : "結果を見る"}</button>`);
    Sound.play("flyin");
    const sum = $("sumBase");
    const envs = el.overlay.querySelectorAll(".env");
    let acc = 0;
    let cuts = 0;
    await wait(450 + n * 35);
    for (let i = 0; i < n; i++) {
      const gift = r.gifts[i];
      const key = gift.env.key;
      envs[i].scrollIntoView({ block: "nearest" });
      if (key === "SSR") {
        skipping = false; // 虹は早送り中でも必ず見せる
        envs[i].classList.add("ready");
        await wait(500);
      }
      const showCut = key === "SSR" || (key === "SR" && !skipping && cuts < 2);
      if (showCut) {
        if (key === "SR") cuts++;
        await cutIn(gift);
      }
      envs[i].classList.add("open");
      acc += gift.amount;
      sum.textContent = yen(acc);
      if (!skipping && !showCut) Sound.play(key === "SR" ? "gold" : key === "R" ? "silver" : "coin");
      await wait(key === "N" ? Math.min(260, 2400 / n) : 300);
    }
    await wait(250);
    el.overlay.querySelector(".bonus").classList.add("show");
    Sound.play(r.bonus < 0 ? "bad" : "good");
    await wait(500);
    el.overlay.querySelector(".sum-total").classList.add("show");
    Sound.play("total");
    confetti(el.overlay, 50);
    await countUp($("sumTotal"), r.base, r.total, 700);
    await wait(250);
    el.overlay.querySelector(".sum-share").classList.add("show");
    Sound.play("coin");
    renderHud();
    await pressed(el.overlay.querySelector(".main-btn"));

    const oldStage = Logic.stageOf(g.age);
    if (!Logic.nextYear(g)) return resultScene();
    await newYear(Logic.stageOf(g.age) !== oldStage);
  }

  async function newYear(promoted) {
    endAsked = false;
    skipping = false;
    const label = ["", "小学生になった！", "中学生になった！", "高校生になった！"][Logic.stageOf(g.age)];
    el.banner.innerHTML = `<div><small>あけましておめでとう</small><strong>${g.age}<span>歳</span></strong><p>${promoted ? `${label}<em>物価もお小遣いもアップ</em>` : Logic.schoolOf(g.age)}</p></div>`;
    el.banner.classList.toggle("promoted", promoted);
    el.banner.hidden = false;
    Sound.play("year");
    if (promoted) confetti(el.banner, 50);
    closeOverlay();
    renderAll(false);
    await wait(promoted ? 1700 : 950);
    el.banner.hidden = true;
    beginYear();
  }

  // ---------- 結果 ----------
  async function resultScene() {
    setAuto(false);
    $("autoBtns").hidden = true;
    const r = Logic.rankOf(g.received);
    openOverlay("result", `<header><small>18歳までの14年間</small><h2>けっか発表</h2></header>
      <div class="rank-row"><div class="rank-chara">${Art.character(3, "happy")}</div>
        <div><b class="rank">${r.rank}</b><p class="rank-title">${r.title}</p></div></div>
      <div class="final"><small>もらったお年玉の合計</small><div><b id="finalMoney">0</b>円</div></div>
      <div id="resultChart"></div>
      <dl><div><dt>もらったお小遣い</dt><dd>${yen(g.earned)}円</dd></div><div><dt>使ったお小遣い</dt><dd>${yen(g.spent)}円</dd></div>
        <div><dt>お年玉が最高だった年</dt><dd>${g.best.age}歳 ${yen(g.best.amount)}円</dd></div><div><dt>当たりのポチ袋</dt><dd>虹${g.pulls.SSR}・金${g.pulls.SR}・銀${g.pulls.R}</dd></div></dl>
      <div class="stat-row">${STATS.map((s) => `<div style="--c:${s.color}"><span>${s.name}</span><b>${g.stats[s.key]}</b></div>`).join("")}</div>
      <button class="main-btn">もう一度あそぶ</button>`);
    Charts.allowance($("resultChart"), g, 165);
    Sound.play("page");
    await countUp($("finalMoney"), 0, g.received, 1400);
    el.overlay.querySelector(".rank-row").classList.add("show");
    Sound.play("SSR");
    confetti(el.overlay, 70);
    await pressed(el.overlay.querySelector(".main-btn"));
    start();
  }

  // ---------- 小窓 ----------
  let modalFrom = null;
  function openModal(title, html, cls = "") {
    modalFrom = document.activeElement;
    el.modal.innerHTML = `<div class="sheet ${cls}" role="dialog" aria-modal="true" aria-label="${title}"><header><h2>${title}</h2><button class="close" aria-label="閉じる">×</button></header><div class="sheet-body">${html}</div></div>`;
    el.modal.hidden = false;
    el.modal.querySelector(".close").focus({ preventScroll: true });
    Sound.play("tap");
  }
  function closeModal() {
    el.modal.hidden = true;
    if (modalFrom) modalFrom.focus({ preventScroll: true });
  }

  function openChart() {
    openModal("お小遣いのうつりかわり", `<div id="moneyChart"></div>${Charts.yearTable(g)}`);
    Charts.allowance($("moneyChart"), g);
  }
  function openHelp() {
    openModal("あそびかた", `<ol class="steps"><li>1年にスタミナは${CONFIG.maxStamina}つ。カードを選び、もう一度タップすると実行します。</li>
      <li>行動するたびにお小遣いがもらえます。習い事、お店、カードの引き直しにどんどん使って自分をみがきましょう。</li>
      <li>▶で年末へ。成績や大会の結果でお年玉とごほうびが変わります。</li>
      <li>初詣のお賽銭が多いほど、銀・金・虹のポチ袋が出やすくなります。</li>
      <li>お年玉の${Math.round(CONFIG.giftShare * 100)}%はお小遣いに。18歳までにもらったお年玉の合計でランクが決まります。</li></ol>
      <ul class="roles">${STATS.map((s) => `<li><i style="background:${s.color}"></i><b>${s.name}</b>${s.role}</li>`).join("")}</ul>
      <p class="note">カードのレア度は N・R・SR・SSR の順に効果が高くなります。年齢が上がると、もらえるお小遣いも値段も上がります。お小遣いが余っても最後のランクには入らないので、使い切るのがおすすめです。残ったスタミナは次の年に持ち越せません。右下の Auto を押すと自動で進み、「高速」を押すとその約${CONFIG.fastSpeed}倍の速さで進みます。カードや▶を押すと止まります。演出中に画面をタップすると早送りします。</p><button class="sub-btn" id="btnHelpCalm">${calmLabel()}</button>`);
    $("btnHelpCalm").addEventListener("click", toggleCalm);
  }

  // ---------- 開始 ----------
  function start() {
    $("play").hidden = false;
    $("autoBtns").hidden = false;
    g = Logic.newGame();
    selected = -1;
    endAsked = false;
    skipping = false;
    closeOverlay();
    beginYear();
  }

  function titleScene() {
    el.bg.innerHTML = Art.background(0);
    openOverlay("title", `<div class="logo"><small>ドーパミン育成シミュレーション</small><h1>お年玉<br>ドリーム</h1></div>
      <div class="title-charas">${[0, 1, 2, 3].map((s) => Art.character(s, s % 2 ? "normal" : "happy")).join("")}</div>
      <div class="title-foot"><p>お小遣いをかせいで、使って、自分をみがこう！<br>めざせ、お年玉王！</p>
      <button class="main-btn show" id="btnStart">はじめる</button><div class="title-btns"><button class="sub-btn" id="btnTitleHelp">あそびかた</button><button class="sub-btn" id="btnCalm">${calmLabel()}</button></div></div>`);
    $("btnCalm").addEventListener("click", toggleCalm);
    $("btnStart").addEventListener("click", () => { Sound.play("year"); start(); });
    $("btnTitleHelp").addEventListener("click", openHelp);
  }

  // スマホでは指を離したときにやっと音を出せるようになるため、pointerup でも試す
  for (const type of ["pointerdown", "pointerup"]) document.addEventListener(type, Sound.unlock);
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
  $("btnAuto").addEventListener("click", () => { Sound.play("tap"); setAuto(!auto || fast); });
  $("btnFast").addEventListener("click", () => { Sound.play("tap"); setAuto(!fast, !fast); });
  $("btnReroll").addEventListener("click", () => { setAuto(false); onReroll(); });
  $("btnShop").addEventListener("click", openShop);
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
