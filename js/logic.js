// ゲームの計算処理。画面には触らない。
const Logic = (() => {
  const emptyStats = () => Object.fromEntries(STATS.map((s) => [s.key, 0]));
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const band = (age) => CONFIG.ageBands.find((b) => age <= b.max);
  const forAge = (list, age) => list.filter((e) => age >= e.min && age <= e.max);
  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  // 0=園 1=小学生 2=中学生 3=高校生
  const stageOf = (age) => (age <= 6 ? 0 : age <= 12 ? 1 : age <= 15 ? 2 : 3);

  function schoolOf(age) {
    if (age <= 6) return age === 5 ? "年中さん" : "年長さん";
    if (age <= 12) return `小学${age - 6}年生`;
    if (age <= 15) return `中学${age - 12}年生`;
    return `高校${age - 15}年生`;
  }

  // 物価をかけた金額（10円単位）
  const price = (base, age) => Math.round((base * band(age).costRate) / 10) * 10;
  const kindOf = (card) => (card.earn ? "earn" : card.cost ? "paid" : "free");

  // ---------- 手札 ----------
  // kind: "free"=無料 "paid"=お金を使う "earn"=かせぐ 省略=すべて
  function drawCard(age, exclude, kind) {
    const pool = CARDS.filter((c) => c.minAge <= age && !exclude.includes(c) && (!kind || kindOf(c) === kind));
    // 候補にあるレア度だけで、出現率に応じて抽選する
    const rates = Object.entries(CONFIG.tierRate).filter(([t]) => pool.some((c) => c.tier === t));
    let roll = Math.random() * rates.reduce((sum, [, rate]) => sum + rate, 0);
    const [tier] = rates.find(([, rate]) => (roll -= rate) < 0) || rates[0];
    return pick(pool.filter((c) => c.tier === tier));
  }

  // 実行ずみのカードは残し、ほかの枠を配り直す。直前の手札と同じカードは出さない
  function drawHand(g, old = []) {
    const hand = Array.from({ length: CONFIG.handSize }, (_, i) => (old[i] && old[i].used ? old[i] : null));
    const exclude = old.map((s) => s.card);
    const kinds = Object.entries(CONFIG.minCards).flatMap(([kind, n]) => Array(n).fill(kind));
    const empty = shuffle(hand.map((s, i) => (s ? -1 : i)).filter((i) => i >= 0));
    empty.forEach((i, n) => {
      const card = drawCard(g.age, exclude, kinds[n]);
      exclude.push(card);
      hand[i] = { card, cost: price(card.cost, g.age), earn: price(card.earn || 0, g.age), used: false };
    });
    return hand;
  }

  const rerollCost = (g) => price(CONFIG.rerollCost, g.age) * 2 ** g.rerolls;
  const canReroll = (g) => g.stamina > 0 && g.money >= rerollCost(g) && g.hand.some((s) => !s.used);
  function reroll(g) {
    if (!canReroll(g)) return false;
    pay(g, rerollCost(g), "カードの引き直し");
    g.rerolls++;
    g.hand = drawHand(g, g.hand);
    return true;
  }

  // ---------- 開始と1年の初め ----------
  function newGame() {
    const g = {
      age: CONFIG.startAge,
      money: CONFIG.startMoney,
      stats: emptyStats(),
      gear: Object.fromEntries(GEAR.map((x) => [x.id, 0])),
      seen: [], // 起きたばったりイベント
      history: [{ age: CONFIG.startAge, money: CONFIG.startMoney, label: "スタート" }],
      years: [], // 年ごとの集計（グラフの表に使う）
      received: 0, // もらったお年玉の合計
      earned: 0, // もらったお小遣いの合計
      spent: 0, // 使ったお小遣いの合計
      best: { age: CONFIG.startAge, amount: 0 },
      pulls: Object.fromEntries(CONFIG.envelopes.map((e) => [e.key, 0])),
    };
    startYear(g);
    return g;
  }

  function startYear(g) {
    g.stamina = g.staminaMax = CONFIG.maxStamina;
    g.rerolls = 0;
    g.happened = 0;
    g.yearSpent = 0;
    g.yearEarned = 0;
    g.buff = { gift: 0, luck: 0, study: 0, sport: 0 }; // 今年だけの効果
    g.hand = drawHand(g);
    g.shop = shuffle(forAge(SHOP_ITEMS, g.age)).slice(0, CONFIG.shopSize)
      .map((item) => ({ item, cost: price(item.price, g.age), used: false }));
  }

  // ---------- お小遣いと能力の出入り ----------
  const record = (g, label) => g.history.push({ age: g.age, money: g.money, label: `${g.age}歳 ${label}` });

  // 足りないときは払える分だけ払う。払った額を返す
  function pay(g, amount, label) {
    const paid = Math.min(amount, g.money);
    if (!paid) return 0;
    g.money -= paid;
    g.spent += paid;
    g.yearSpent += paid;
    record(g, label);
    return paid;
  }

  function earn(g, amount, label) {
    if (!amount) return 0;
    g.money += amount;
    g.earned += amount;
    g.yearEarned += amount;
    record(g, label);
    return amount;
  }

  function addStats(g, up) {
    for (const [k, v] of Object.entries(up)) g.stats[k] = Math.max(0, g.stats[k] + v);
  }
  function addBuff(g, from) {
    for (const k of Object.keys(g.buff)) g.buff[k] += from[k] || 0;
  }

  const gearSum = (g, key) => GEAR.reduce((sum, x) => sum + (x[key] || 0) * g.gear[x.id], 0);
  const allowanceOf = (g, base) => Math.round((price(base, g.age) * (1 + gearSum(g, "allowance"))) / 10) * 10;

  // 年の初めのお小遣い
  const yearAllowance = (g) => earn(g, allowanceOf(g, CONFIG.yearAllowance), "年の初めのお小遣い");

  // 持ち物の効果をかけた、カードの上昇量
  function gainOf(g, card) {
    const up = {};
    for (const [k, v] of Object.entries(card.up)) {
      const boost = GEAR.reduce((sum, x) => sum + ((x.boost && x.boost[k]) || 0) * g.gear[x.id], 0);
      up[k] = Math.round(v * (1 + boost));
    }
    return up;
  }

  // ---------- 行動 ----------
  // null なら実行できる。できないときは理由を返す。
  function blockReason(g, slot) {
    if (slot.used) return "実行ずみ";
    if (slot.card.stamina > g.stamina) return "スタミナが足りない";
    if (slot.cost > g.money) return "お小遣いが足りない";
    return null;
  }

  const canAct = (g) => g.hand.some((slot) => !blockReason(g, slot));

  function act(g, slot) {
    if (blockReason(g, slot)) return null;
    const up = gainOf(g, slot.card);
    slot.used = true;
    slot.up = up; // あとで持ち物を買っても、実行したときの値のまま表示する
    g.stamina -= slot.card.stamina;
    pay(g, slot.cost, slot.card.name);
    addStats(g, up);
    earn(g, slot.earn, slot.card.name);
    const allowance = earn(g, allowanceOf(g, CONFIG.allowance) * slot.card.stamina, "お小遣い");
    return { up, allowance };
  }

  // ---------- お店 ----------
  // 次のレベルの値段。null なら最大レベル
  function gearCost(g, gear) {
    const step = CONFIG.gearPrice[g.gear[gear.id]];
    return step ? price(gear.price * step, g.age) : null;
  }

  function buyGear(g, gear) {
    const cost = gearCost(g, gear);
    if (cost === null || cost > g.money) return false;
    g.gear[gear.id]++;
    pay(g, cost, `${gear.name} Lv.${g.gear[gear.id]}`);
    return true;
  }

  function buyItem(g, slot) {
    if (slot.used || slot.cost > g.money) return false;
    slot.used = true;
    pay(g, slot.cost, slot.item.name);
    if (slot.item.up) addStats(g, slot.item.up);
    if (slot.item.stamina) {
      g.stamina += slot.item.stamina;
      g.staminaMax += slot.item.stamina;
    }
    addBuff(g, slot.item);
    return true;
  }

  // 今買える品物の数（お店のボタンに出す）
  const buyable = (g) =>
    g.shop.filter((s) => !s.used && s.cost <= g.money).length +
    GEAR.filter((x) => gearCost(g, x) !== null && gearCost(g, x) <= g.money).length;

  // ---------- ばったりイベント ----------
  function happening(g) {
    if (g.happened >= CONFIG.happenMax || Math.random() >= CONFIG.happenRate) return null;
    const all = forAge(HAPPENINGS, g.age);
    const fresh = all.filter((e) => !g.seen.includes(e));
    const event = pick(fresh.length ? fresh : all);
    g.happened++;
    g.seen.push(event);
    const choices = event.choices.map((c) => ({ ...c, cost: price(c.cost || 0, g.age), money: price(c.money || 0, g.age) }));
    return { ...event, choices };
  }

  function choose(g, event, choice) {
    if (choice.cost > g.money) return null;
    pay(g, choice.cost, event.title);
    const failed = !!choice.risk && Math.random() < choice.risk.chance;
    const result = failed ? { ...choice.risk, money: price(choice.risk.money || 0, g.age) } : choice;
    if (result.up) addStats(g, result.up);
    addBuff(g, result);
    earn(g, result.money, event.title);
    return { ...result, failed, won: !failed && !!choice.risk };
  }

  // ---------- 年末 ----------
  function judge(g, def) {
    const years = g.age - CONFIG.startAge + 1;
    const noise = (Math.random() * 2 - 1) * CONFIG.scoreSpread;
    const score = (g.stats[def.stat] + noise) / (CONFIG.expectedPerYear * years) + g.buff[def.stat];
    const grade = def.grades.find((r) => score >= r.min);
    const title = g.age === CONFIG.endAge ? def.finalName : def.names[stageOf(g.age)];
    return { type: "grade", icon: def.icon, title, text: grade.text, grade: grade.label,
      level: def.grades.indexOf(grade), bonus: grade.bonus, money: grade.money };
  }

  // 1年の出来事を決めて反映し、表示用の一覧を返す
  function yearEvents(g) {
    const life = pick(forAge(LIFE_EVENTS, g.age).filter((e) => e !== g.lastLife));
    const purse = pick(forAge(MONEY_EVENTS, g.age).filter((e) => e !== g.lastPurse));
    g.lastLife = life;
    g.lastPurse = purse;
    const events = [{ type: "life", ...life }, { type: "purse", ...purse }, judge(g, STUDY_EVENT), judge(g, SPORT_EVENT)];
    const chance = Math.min(CONFIG.luckyMax, CONFIG.luckyBase + g.stats.virtue * CONFIG.luckyPerVirtue);
    if (Math.random() < chance) events.push({ type: "lucky", ...pick(LUCKY_EVENTS) });

    for (const e of events) {
      if (e.up) addStats(g, e.up);
      if (e.luck) addBuff(g, { luck: e.luck });
      if (!e.money) continue;
      const amount = price(Math.abs(e.money), g.age);
      e.money = e.money > 0 ? earn(g, amount, e.title) : -pay(g, amount, e.title);
    }
    return events;
  }

  // ---------- 初詣とお年玉 ----------
  const offeringsOf = (g) =>
    CONFIG.offerings.map((o) => ({ ...o, cost: o.fixed ? Math.min(o.fixed, g.money) : price(o.cost, g.age) }));

  function offer(g, offering) {
    if (offering.cost > g.money) return false;
    pay(g, offering.cost, "初詣のお賽銭");
    return true;
  }

  // envelopes は良い順にならんでいて、最後（ふつうの袋）が残りの確率になる
  function drawEnvelope(g, luck) {
    const list = CONFIG.envelopes;
    let roll = Math.random();
    return list.find((e, i) =>
      i === list.length - 1 || (roll -= Math.min(e.max, (e.base + g.stats.virtue * e.perVirtue) * (1 + luck))) < 0);
  }

  // お年玉を計算して受け取る
  function receiveGifts(g, events, offering) {
    const order = CONFIG.envelopes;
    const rate = band(g.age).rate * (1 + g.stats.charm / CONFIG.charmDivisor);
    const count = CONFIG.baseGivers + Math.floor(g.stats.people / CONFIG.peoplePerGiver);
    const luck = g.buff.luck + offering.luck + gearSum(g, "luck");
    const draws = Array.from({ length: count }, () => drawEnvelope(g, luck));
    if (offering.guarantee) {
      const floor = order.findIndex((e) => e.key === offering.guarantee);
      if (!draws.some((e) => order.indexOf(e) <= floor)) draws[Math.floor(Math.random() * count)] = order[floor];
    }
    const gifts = draws.map((env, i) => {
      const spread = 1 + (Math.random() * 2 - 1) * CONFIG.giftSpread;
      g.pulls[env.key]++;
      return { name: GIVERS[i] || `知り合い${i - GIVERS.length + 1}`, env, amount: Math.round((rate * spread * env.times) / 100) * 100 };
    });
    const base = gifts.reduce((sum, x) => sum + x.amount, 0);
    const bonus = events.reduce((sum, e) => sum + (e.bonus || 0), 0) + g.buff.gift;
    const total = Math.round((base * (1 + bonus)) / 100) * 100;

    g.received += total;
    if (total > g.best.amount) g.best = { age: g.age, amount: total };
    const share = earn(g, Math.round((total * CONFIG.giftShare) / 10) * 10, "お年玉の一部");
    g.years.push({ age: g.age, earned: g.yearEarned, spent: g.yearSpent, gift: total, money: g.money });
    return { gifts, base, bonus, total, share, best: order.find((e) => draws.includes(e)) };
  }

  // 次の年へ。最後の年なら false
  function nextYear(g) {
    if (g.age >= CONFIG.endAge) return false;
    g.age++;
    startYear(g);
    return true;
  }

  const rankOf = (received) => CONFIG.ranks.find((r) => received >= r.min);

  // ---------- オート ----------
  const worth = (up) => Object.entries(up || {}).reduce((sum, [k, v]) => sum + v * CONFIG.auto.weight[k], 0);
  const moneyWorth = (g, yen) => (yen / band(g.age).costRate) * CONFIG.auto.moneyValue;

  // 一度に使ってよい額。最後の年は使い切ってよい
  const autoLimit = (g, ratio) => g.money * (g.age === CONFIG.endAge ? 1 : ratio);

  // 実行するカードの番号。選べるものがなければ -1
  function autoPick(g) {
    let best = -1;
    let bestScore = -Infinity;
    g.hand.forEach((slot, i) => {
      if (blockReason(g, slot) || slot.cost > autoLimit(g, CONFIG.auto.maxCostRatio)) return;
      const score = (worth(gainOf(g, slot.card)) + moneyWorth(g, slot.earn - slot.cost)) / slot.card.stamina;
      if (score > bestScore) { best = i; bestScore = score; }
    });
    return best;
  }

  // お店で買うもの。{ gear } か { slot }、なければ null
  function autoShop(g) {
    const limit = autoLimit(g, CONFIG.auto.shopRatio);
    const slots = g.shop.filter((s) => !s.used && s.cost <= limit);
    const energy = slots.find((s) => s.item.stamina);
    if (energy) return { slot: energy };
    const gears = GEAR.map((gear) => ({ gear, cost: gearCost(g, gear) }))
      .filter((x) => x.cost !== null && x.cost <= limit)
      .sort((a, b) => a.cost - b.cost);
    if (gears.length && g.age <= CONFIG.auto.gearUntil) return { gear: gears[0].gear };
    const slot = slots.sort((a, b) => b.cost - a.cost)[0];
    return slot ? { slot } : null;
  }

  function autoChoice(g, event) {
    const value = (x) =>
      worth(x.up) + moneyWorth(g, x.money || 0) + 100 * (x.gift || 0) + 20 * (x.luck || 0) + 30 * ((x.study || 0) + (x.sport || 0));
    const scores = event.choices.map((c) => {
      if (c.cost > autoLimit(g, CONFIG.auto.maxCostRatio)) return c.cost ? -Infinity : 0;
      const miss = c.risk ? c.risk.chance : 0;
      const missed = miss ? value({ ...c.risk, money: price(c.risk.money || 0, g.age) }) : 0;
      return value(c) * (1 - miss) + missed * miss - moneyWorth(g, c.cost);
    });
    return scores.indexOf(Math.max(...scores));
  }

  // お賽銭の番号
  function autoOffer(g) {
    const limit = autoLimit(g, CONFIG.auto.maxCostRatio);
    return Math.max(0, offeringsOf(g).findLastIndex((o) => o.cost <= limit));
  }

  return {
    newGame, yearAllowance, act, canAct, blockReason, gainOf, rerollCost, canReroll, reroll,
    gearCost, buyGear, buyItem, buyable, happening, choose, yearEvents, offeringsOf, offer, receiveGifts,
    nextYear, rankOf, stageOf, schoolOf, autoPick, autoShop, autoChoice, autoOffer,
  };
})();
