// ゲームの計算処理。画面には触らない。
const Logic = (() => {
  const emptyStats = () => Object.fromEntries(STATS.map((s) => [s.key, 0]));
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const band = (age) => CONFIG.ageBands.find((b) => age <= b.max);

  // 0=園 1=小学生 2=中学生 3=高校生
  const stageOf = (age) => (age <= 6 ? 0 : age <= 12 ? 1 : age <= 15 ? 2 : 3);

  function schoolOf(age) {
    if (age <= 6) return age === 5 ? "年中さん" : "年長さん";
    if (age <= 12) return `小学${age - 6}年生`;
    if (age <= 15) return `中学${age - 12}年生`;
    return `高校${age - 15}年生`;
  }

  const costOf = (card, age) => card.cost * band(age).costRate;

  // price: "free"=無料だけ "paid"=有料だけ 省略=どちらも
  function drawCard(age, exclude, price) {
    const pool = CARDS.filter(
      (c) => c.minAge <= age && !exclude.includes(c) && (!price || (price === "paid") === c.cost > 0)
    );
    // 候補にあるレア度だけで、出現率に応じて抽選する
    const rates = Object.entries(CONFIG.tierRate).filter(([t]) => pool.some((c) => c.tier === t));
    let roll = Math.random() * rates.reduce((sum, [, rate]) => sum + rate, 0);
    const [tier] = rates.find(([, rate]) => (roll -= rate) < 0) || rates[0];
    return pick(pool.filter((c) => c.tier === tier));
  }

  function drawHand(age) {
    const hand = [];
    for (let i = 0; i < CONFIG.handSize; i++) {
      const price = i < CONFIG.minFreeCards ? "free" : i < CONFIG.minFreeCards + CONFIG.minPaidCards ? "paid" : null;
      hand.push(drawCard(age, hand, price));
    }
    for (let i = hand.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [hand[i], hand[j]] = [hand[j], hand[i]];
    }
    return hand.map((card) => ({ card, cost: costOf(card, age), used: false }));
  }

  function newGame() {
    const g = {
      age: CONFIG.startAge,
      money: CONFIG.startMoney,
      stamina: CONFIG.maxStamina,
      stats: emptyStats(),
      hand: [],
      history: [{ x: CONFIG.startAge, money: CONFIG.startMoney, label: "スタート" }],
      years: [], // 年ごとの集計（資産グラフの表に使う）
      yearSpent: 0,
      received: 0,
      spent: 0,
      gold: 0,
      actions: 0,
      best: { age: CONFIG.startAge, amount: 0 },
    };
    g.hand = drawHand(g.age);
    return g;
  }

  const record = (g, x, label) => g.history.push({ x, money: g.money, label });

  function addStats(g, up) {
    for (const [k, v] of Object.entries(up)) g.stats[k] = Math.max(0, g.stats[k] + v);
  }

  // null なら実行できる。できないときは理由を返す。
  function blockReason(g, slot) {
    if (slot.used) return "実行ずみ";
    if (slot.card.stamina > g.stamina) return "スタミナが足りない";
    if (slot.cost > g.money) return "お金が足りない";
    return null;
  }

  const canAct = (g) => g.hand.some((slot) => !blockReason(g, slot));

  // オートで実行するカードの番号。選べるものがなければ -1
  function autoPick(g) {
    const { weight, maxCostRatio } = CONFIG.auto;
    let best = -1;
    let bestScore = 0;
    g.hand.forEach((slot, i) => {
      if (blockReason(g, slot) || slot.cost > g.money * maxCostRatio) return;
      const gain = Object.entries(slot.card.up).reduce((sum, [k, v]) => sum + v * weight[k], 0);
      const score = gain / slot.card.stamina;
      if (score > bestScore) { best = i; bestScore = score; }
    });
    return best;
  }

  function act(g, slot) {
    if (blockReason(g, slot)) return false;
    slot.used = true;
    g.stamina -= slot.card.stamina;
    g.money -= slot.cost;
    g.spent += slot.cost;
    g.yearSpent += slot.cost;
    g.actions++;
    addStats(g, slot.card.up);
    record(g, g.age + (CONFIG.maxStamina - g.stamina) / (CONFIG.maxStamina + 1), `${g.age}歳 ${slot.card.name}`);
    return true;
  }

  function judge(g, def) {
    const years = g.age - CONFIG.startAge + 1;
    const noise = (Math.random() * 2 - 1) * CONFIG.scoreSpread;
    const score = (g.stats[def.stat] + noise) / (CONFIG.expectedPerYear * years);
    const grade = def.grades.find((r) => score >= r.min);
    const title = g.age === CONFIG.endAge ? def.finalName : def.names[stageOf(g.age)];
    return { type: "grade", icon: def.icon, title, text: grade.text, grade: grade.label,
      level: def.grades.indexOf(grade), bonus: grade.bonus };
  }

  // 1年の出来事を決めて反映し、表示用の一覧を返す
  function yearEvents(g) {
    const events = [];
    const life = pick(LIFE_EVENTS.filter((e) => g.age >= e.min && g.age <= e.max && e !== g.lastLife));
    g.lastLife = life;
    events.push({ type: "life", ...life });
    events.push(judge(g, STUDY_EVENT));
    events.push(judge(g, SPORT_EVENT));

    const chance = Math.min(CONFIG.luckyMax, CONFIG.luckyBase + g.stats.virtue * CONFIG.luckyPerVirtue);
    if (Math.random() < chance) {
      const lucky = pick(LUCKY_EVENTS);
      events.push({ type: "lucky", ...lucky, money: (lucky.money || 0) * band(g.age).rate });
    }
    for (const e of events) {
      if (e.up) addStats(g, e.up);
      if (e.money) g.money += e.money;
    }
    record(g, g.age + 1, `${g.age}歳 年末の出来事`);
    return events;
  }

  // お年玉を計算して受け取る
  function receiveGifts(g, events) {
    const rate = band(g.age).rate * (1 + g.stats.charm / CONFIG.charmDivisor);
    const count = CONFIG.baseGivers + Math.floor(g.stats.people / CONFIG.peoplePerGiver);
    const goldChance = Math.min(CONFIG.goldMax, CONFIG.goldBase + g.stats.virtue * CONFIG.goldPerVirtue);
    const gifts = [];
    for (let i = 0; i < count; i++) {
      const gold = Math.random() < goldChance;
      const spread = 1 + (Math.random() * 2 - 1) * CONFIG.giftSpread;
      const amount = Math.round((rate * spread * (gold ? CONFIG.goldTimes : 1)) / 100) * 100;
      gifts.push({ name: GIVERS[i] || `知り合い${i - GIVERS.length + 1}`, gold, amount });
    }
    const base = gifts.reduce((sum, x) => sum + x.amount, 0);
    const bonus = events.reduce((sum, e) => sum + (e.bonus || 0), 0);
    const total = Math.round((base * (1 + bonus)) / 100) * 100;

    g.money += total;
    g.received += total;
    g.gold += gifts.filter((x) => x.gold).length;
    if (total > g.best.amount) g.best = { age: g.age, amount: total };
    record(g, g.age + 1, `${g.age}歳 お年玉`);
    g.years.push({ age: g.age, spent: g.yearSpent, gift: total, money: g.money });
    g.yearSpent = 0;
    return { gifts, base, bonus, total };
  }

  // 次の年へ。最後の年なら false
  function nextYear(g) {
    if (g.age >= CONFIG.endAge) return false;
    g.age++;
    g.stamina = CONFIG.maxStamina;
    g.hand = drawHand(g.age);
    return true;
  }

  const rankOf = (money) => CONFIG.ranks.find((r) => money >= r.min);

  return { newGame, act, canAct, autoPick, blockReason, yearEvents, receiveGifts, nextYear, rankOf, stageOf, schoolOf };
})();
