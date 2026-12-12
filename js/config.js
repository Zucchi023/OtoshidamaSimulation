// ゲーム全体の数値設定。バランス調整はこのファイルと cards.js / shop.js / events.js だけで行える。
const CONFIG = {
  title: "お年玉ドリーム",
  startAge: 5,
  endAge: 18,
  startMoney: 3000, // 最初のお小遣い
  maxStamina: 3,
  handSize: 5,
  // 手札に必ず入る枚数。残りの枠はすべての行動から選ぶ
  minCards: { free: 1, earn: 1, paid: 2 },

  // 演出の速さ。高速オートの間は fastSpeed もかける
  speed: 1,
  fastSpeed: 5,

  // オート。（上がる能力 × weight の合計）÷ スタミナ が大きいカードを選ぶ
  auto: {
    weight: { charm: 1, sport: 1, study: 1, people: 1, virtue: 1 },
    moneyValue: 0.012, // 1円（5歳の物価）を能力いくつ分とみなすか
    maxCostRatio: 0.7, // お小遣いのこの割合を超える行動は選ばない
    shopRatio: 0.45, // お店で一度に使ってよい割合
    gearUntil: 17, // この年齢まで、お店で持ち物を優先して買う
    selectWait: 550, // カードを選んでから実行するまで（ミリ秒）
    stepWait: 450, // 次の行動に移るまで
    resultWait: 1100, // 年末などの画面で次へ進むまで
  },

  // 主人公の画像を用意したら、ここにパスを書くと差し替わる（null なら自動で描いた絵）
  // 順番: 幼児 / 小学生 / 中学生 / 高校生   例: "img/child.png"
  characterImages: [null, null, null, null],

  // カードの出現率（%）
  tierRate: { N: 44, R: 33, SR: 17, SSR: 6 },

  // 年齢ごとの相場。
  //   rate     お年玉1人あたりの基準額
  //   costRate 物価。行動・お店・出来事・お小遣いの金額すべてにかかる
  ageBands: [
    { max: 6, rate: 1000, costRate: 1 },
    { max: 9, rate: 1500, costRate: 2 },
    { max: 12, rate: 2500, costRate: 4 },
    { max: 15, rate: 4000, costRate: 7 },
    { max: 18, rate: 6000, costRate: 12 },
  ],

  // お小遣い（金額はすべて 物価 をかける）
  allowance: 400, // 行動するたび、使ったスタミナ1つにつきもらえる額
  yearAllowance: 1000, // 年の初めにもらえる額
  giftShare: 0.2, // お年玉のうち、お小遣いになる割合（残りはおうちの人が貯金）
  rerollCost: 300, // 手札の引き直し。同じ年に引くたび2倍になる

  // 行動のあとに起きる「ばったりイベント」
  happenRate: 0.5,
  happenMax: 2, // 1年に起きる最大の回数

  // お店。毎年ならぶ日がわり品の数
  shopSize: 4,
  gearPrice: [1, 1.5, 2.2, 3.2, 4.5], // 持ち物のレベルごとの値段の倍率

  // 初詣のお賽銭。luck は当たり袋の確率の上乗せ、guarantee は1枚確定
  offerings: [
    { name: "5円玉", icon: "🪙", fixed: 5, luck: 0, text: "ご縁がありますように" },
    { name: "お札", icon: "💴", cost: 800, luck: 0.8, text: "当たり袋 1.8倍" },
    { name: "大奮発", icon: "💰", cost: 2500, luck: 1.5, guarantee: "SR", text: "当たり袋 2.5倍＋金以上1枚確定" },
  ],

  // お年玉
  baseGivers: 3, // 人脈0でもくれる人数
  peoplePerGiver: 30, // 人脈がこの値増えるごとに1人増える
  charmDivisor: 250, // 愛嬌がこの値のとき1人あたりの額が2倍
  giftSpread: 0.3, // 1人ごとの額のばらつき（±30%）

  // ポチ袋のレア度（良い順）。確率 =（base + 徳 × perVirtue）×（1 + 運の上乗せ）、上限 max
  envelopes: [
    { key: "SSR", name: "虹のポチ袋", call: "超大当たり！！", times: 8, base: 0.004, perVirtue: 0.00008, max: 0.06 },
    { key: "SR", name: "金のポチ袋", call: "大当たり！", times: 3, base: 0.02, perVirtue: 0.0003, max: 0.2 },
    { key: "R", name: "銀のポチ袋", call: "当たり", times: 1.6, base: 0.1, perVirtue: 0.0007, max: 0.45 },
    { key: "N", name: "ポチ袋", call: "", times: 1, base: 1, perVirtue: 0, max: 1 },
  ],

  // 徳で起きる「良い出来事」の確率 = luckyBase + 徳 × luckyPerVirtue
  luckyBase: 0.12,
  luckyPerVirtue: 0.0035,
  luckyMax: 0.9,

  // 成績・大会の判定。（能力 ± ばらつき）÷（1年あたりの目安 × 年数）で決まる
  expectedPerYear: 12,
  scoreSpread: 10,

  // もらったお年玉の合計によるランク（上から順に判定）
  ranks: [
    { min: 4000000, rank: "SS", title: "伝説のお年玉王" },
    { min: 3000000, rank: "S", title: "お年玉マスター" },
    { min: 2200000, rank: "A", title: "親戚中の人気者" },
    { min: 1500000, rank: "B", title: "しっかり者" },
    { min: 800000, rank: "C", title: "ふつうのいい子" },
    { min: 0, rank: "D", title: "のんびりマイペース" },
  ],
};

const STATS = [
  { key: "charm", name: "愛嬌", color: "#f2417f", role: "1人あたりの額が増える" },
  { key: "sport", name: "運動力", color: "#f07a13", role: "大会で勝つとお年玉と賞金が増える" },
  { key: "study", name: "学力", color: "#1c8fe8", role: "成績が良いとお年玉とごほうびが増える" },
  { key: "people", name: "人脈", color: "#17a673", role: "お年玉をくれる人が増える" },
  { key: "virtue", name: "徳", color: "#8b5cf0", role: "良い出来事と当たりのポチ袋が増える" },
];
