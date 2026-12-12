// ゲーム全体の数値設定。バランス調整はこのファイルと cards.js だけで行える。
const CONFIG = {
  title: "お年玉ドリーム",
  startAge: 5,
  endAge: 18,
  startMoney: 3000,
  maxStamina: 3,
  handSize: 5,
  minFreeCards: 2, // 手札に必ず入る無料カードの枚数
  minPaidCards: 1, // 手札に必ず入る有料カードの枚数（0 にすると、ほとんど出なくなる）

  // 演出の速さ。倍速を追加するときはこの値を 2 や 3 にする。
  speed: 1,

  // オート。（上がる能力 × weight の合計）÷ スタミナ が大きいカードを選ぶ
  auto: {
    weight: { charm: 1, sport: 1, study: 1, people: 1, virtue: 1 },
    maxCostRatio: 0.35, // 所持金のこの割合を超える有料行動は選ばない
    selectWait: 550, // カードを選んでから実行するまで（ミリ秒）
    stepWait: 450, // 次の行動に移るまで
    resultWait: 1100, // 年末の画面で次へ進むまで
  },

  // 主人公の画像を用意したら、ここにパスを書くと差し替わる（null なら自動で描いた絵）
  // 順番: 幼児 / 小学生 / 中学生 / 高校生   例: "img/child.png"
  characterImages: [null, null, null, null],

  // カードの出現率（%）
  tierRate: { N: 50, R: 32, SR: 14, SSR: 4 },

  // 年齢ごとの相場。rate=お年玉1人あたりの基準額、costRate=有料行動の費用の倍率
  ageBands: [
    { max: 6, rate: 1000, costRate: 1 },
    { max: 9, rate: 2000, costRate: 2 },
    { max: 12, rate: 3000, costRate: 3 },
    { max: 15, rate: 5000, costRate: 5 },
    { max: 18, rate: 8000, costRate: 8 },
  ],

  // お年玉
  baseGivers: 3, // 人脈0でもくれる人数
  peoplePerGiver: 15, // 人脈がこの値増えるごとに1人増える
  charmDivisor: 100, // 愛嬌がこの値のとき1人あたりの額が2倍
  giftSpread: 0.3, // 1人ごとの額のばらつき（±30%）
  goldBase: 0.02, // 金のポチ袋の確率 = goldBase + 徳 × goldPerVirtue
  goldPerVirtue: 0.0004,
  goldMax: 0.25,
  goldTimes: 3, // 金のポチ袋は何倍か

  // 徳で起きる「良い出来事」の確率 = luckyBase + 徳 × luckyPerVirtue
  luckyBase: 0.1,
  luckyPerVirtue: 0.004,
  luckyMax: 0.85,

  // 成績・大会の判定。（能力 ± ばらつき）÷（1年あたりの目安 × 年数）で決まる
  expectedPerYear: 8,
  scoreSpread: 8,

  // 最終資産によるランク（上から順に判定）
  ranks: [
    { min: 3000000, rank: "SS", title: "伝説のお年玉王" },
    { min: 2400000, rank: "S", title: "お年玉マスター" },
    { min: 1900000, rank: "A", title: "親戚中の人気者" },
    { min: 1400000, rank: "B", title: "しっかり貯金家" },
    { min: 1000000, rank: "C", title: "ふつうのいい子" },
    { min: 0, rank: "D", title: "のんびりマイペース" },
  ],
};

const STATS = [
  { key: "charm", name: "愛嬌", color: "#f2417f", role: "1人あたりの額が増える" },
  { key: "sport", name: "運動力", color: "#f07a13", role: "大会で勝つとお年玉が増える" },
  { key: "study", name: "学力", color: "#1c8fe8", role: "成績が良いとお年玉が増える" },
  { key: "people", name: "人脈", color: "#17a673", role: "お年玉をくれる人が増える" },
  { key: "virtue", name: "徳", color: "#8b5cf0", role: "良い出来事と金のポチ袋が増える" },
];
