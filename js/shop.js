// お店にならぶ品物。price には年齢ごとの物価（config.js の costRate）がかかる。
// スタミナを使わずに買える。

// 持ち物: 一度買うとずっと効く。レベル5まで上げられる。
//   boost: その能力が上がる行動の効果を1レベルごとに増やす割合
const GEAR = [
  { id: "desk", name: "学習机", icon: "🪑", price: 1500, boost: { study: 0.1 }, text: "学力の伸び" },
  { id: "shoes", name: "スポーツシューズ", icon: "👟", price: 1500, boost: { sport: 0.1 }, text: "運動力の伸び" },
  { id: "mirror", name: "おしゃれな鏡", icon: "🪞", price: 1500, boost: { charm: 0.1 }, text: "愛嬌の伸び" },
  { id: "phone", name: "電話", icon: "📱", price: 1500, boost: { people: 0.1 }, text: "人脈の伸び" },
  { id: "altar", name: "神棚", icon: "⛩️", price: 1500, boost: { virtue: 0.1 }, text: "徳の伸び" },
  { id: "bank", name: "ブタの貯金箱", icon: "🐷", price: 2000, allowance: 0.25, text: "もらえるお小遣い" },
  { id: "cat", name: "招き猫", icon: "🐱", price: 2000, luck: 0.2, text: "当たり袋の確率" },
];

// 今年の品: 毎年ランダムに4つならぶ。1つずつ買える。
//   up=能力 / stamina=今年のスタミナ / gift=今年のお年玉 / luck=今年の当たり袋の確率
//   study, sport=今年の成績・大会の判定に足す値
const SHOP_ITEMS = [
  // 能力が上がる品
  { name: "キャラクターヘアピン", icon: "🎀", price: 300, min: 5, max: 12, up: { charm: 9 } },
  { name: "モノマネ入門の本", icon: "🦜", price: 600, min: 7, max: 18, up: { charm: 15 } },
  { name: "流行のスニーカー", icon: "👟", price: 1400, min: 10, max: 18, up: { charm: 20, sport: 8 } },
  { name: "なわとび", icon: "🪢", price: 300, min: 5, max: 12, up: { sport: 9 } },
  { name: "サッカーボール", icon: "⚽", price: 600, min: 5, max: 18, up: { sport: 12, people: 4 } },
  { name: "トレーニング用の重り", icon: "🏋️", price: 1300, min: 13, max: 18, up: { sport: 28 } },
  { name: "ひらがなカード", icon: "🔤", price: 250, min: 5, max: 6, up: { study: 9 } },
  { name: "きょうりゅう図鑑", icon: "🦖", price: 600, min: 5, max: 12, up: { study: 15 } },
  { name: "電子辞書", icon: "📟", price: 1300, min: 12, max: 18, up: { study: 28 } },
  { name: "トランプ", icon: "🃏", price: 300, min: 5, max: 18, up: { people: 9 } },
  { name: "ボードゲーム", icon: "🎲", price: 700, min: 6, max: 18, up: { people: 14, study: 4 } },
  { name: "おそろいのキーホルダー", icon: "🔑", price: 1200, min: 10, max: 18, up: { people: 18, charm: 8 } },
  { name: "花の種", icon: "🌷", price: 250, min: 5, max: 18, up: { virtue: 8 } },
  { name: "手作り募金箱", icon: "📮", price: 600, min: 7, max: 18, up: { virtue: 16 } },
  { name: "寄付つきのノート", icon: "📒", price: 900, min: 6, max: 18, up: { virtue: 12, study: 8 } },
  // スタミナ
  { name: "元気が出るゼリー", icon: "🍮", price: 900, min: 5, max: 18, stamina: 1 },
  { name: "焼き肉弁当", icon: "🍖", price: 900, min: 10, max: 18, stamina: 1 },
  // 今年のお年玉
  { name: "晴れ着のレンタル", icon: "👘", price: 1600, min: 5, max: 18, gift: 0.15 },
  { name: "手書きの年賀はがき", icon: "🎍", price: 900, min: 6, max: 18, gift: 0.08 },
  { name: "おせちの重箱", icon: "🍱", price: 2400, min: 10, max: 18, gift: 0.22 },
  { name: "ご当地の高級おかし", icon: "🍪", price: 1200, min: 8, max: 18, gift: 0.11 },
  // 今年の当たり袋
  { name: "開運のお守り", icon: "🧿", price: 900, min: 5, max: 18, luck: 0.5 },
  { name: "福だるま", icon: "🪆", price: 1600, min: 7, max: 18, luck: 0.9 },
  { name: "金のくまで", icon: "🏮", price: 2800, min: 10, max: 18, luck: 1.5 },
  // 今年の成績と大会
  { name: "合格えんぴつ", icon: "✏️", price: 700, min: 7, max: 18, study: 0.35 },
  { name: "必勝ハチマキ", icon: "🎌", price: 1200, min: 10, max: 18, study: 0.3, sport: 0.3 },
  { name: "はちみつレモン", icon: "🍋", price: 700, min: 5, max: 18, sport: 0.35 },
  { name: "新しいゼッケン", icon: "🎽", price: 1100, min: 8, max: 18, sport: 0.5 },
];
