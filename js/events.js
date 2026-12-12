// 1年の終わりに起きる出来事の一覧

// ふだんの出来事（毎年1つ）。up は能力の変化。
const LIFE_EVENTS = [
  { min: 5, max: 6, icon: "🌰", title: "どんぐり名人", text: "園でいちばん大きなどんぐりを見つけた。", up: { virtue: 3 } },
  { min: 5, max: 6, icon: "🎨", title: "似顔絵をプレゼント", text: "おじいちゃんの似顔絵を描いて、玄関に飾ってもらった。", up: { charm: 4 } },
  { min: 5, max: 6, icon: "🛝", title: "すべり台の主", text: "公園のすべり台で新しい友達ができた。", up: { people: 4 } },
  { min: 5, max: 7, icon: "🚲", title: "補助輪が外れた", text: "何度も転んで、ついに自転車に乗れるようになった。", up: { sport: 4 } },
  { min: 7, max: 9, icon: "🦷", title: "前歯が抜けた", text: "すき間のある笑顔が、親戚に大好評だった。", up: { charm: 4 } },
  { min: 7, max: 12, icon: "🪲", title: "夏休みの大発見", text: "大きなカブトムシをつかまえて、図鑑で調べつくした。", up: { study: 4 } },
  { min: 7, max: 12, icon: "🍛", title: "給食のおかわり王", text: "じゃんけんに勝ち続け、クラスで一目置かれた。", up: { people: 4 } },
  { min: 7, max: 12, icon: "🐇", title: "生き物係", text: "休みの日もウサギのお世話を続けた。", up: { virtue: 4 } },
  { min: 10, max: 12, icon: "🚌", title: "修学旅行", text: "まくら投げで、普段話さない子とも仲良くなった。", up: { people: 5 } },
  { min: 13, max: 15, icon: "🎼", title: "合唱コンクール", text: "クラスの心がひとつになった。", up: { people: 4, charm: 2 } },
  { min: 13, max: 15, icon: "🌙", title: "深夜ラジオにはまる", text: "寝不足だけれど、話のネタは増えた。", up: { charm: 4 } },
  { min: 13, max: 18, icon: "📈", title: "背が伸びた", text: "久しぶりに会った親戚に驚かれた。", up: { sport: 4 } },
  { min: 13, max: 18, icon: "📚", title: "図書室の常連", text: "司書さんにおすすめの本を教えてもらった。", up: { study: 4 } },
  { min: 16, max: 18, icon: "🎪", title: "文化祭", text: "クラスの出し物に長い行列ができた。", up: { people: 4, charm: 2 } },
  { min: 16, max: 18, icon: "💺", title: "席をゆずった", text: "電車でおばあさんにお礼を言われた。", up: { virtue: 5 } },
  { min: 5, max: 18, icon: "❄️", title: "雪だるま作り", text: "近所の子たちと大きな雪だるまを作った。", up: { people: 3 } },
];

// 徳が高いほど起きやすい良い出来事。money はその年齢の相場の何倍か、bonus はお年玉の倍率。
const LUCKY_EVENTS = [
  { icon: "🎰", title: "福引で大当たり", text: "商店街の福引で、金色の玉が出た！", money: 4 },
  { icon: "👵", title: "お礼をもらった", text: "前に助けたおばあさんが、お礼を持ってきてくれた。", money: 3 },
  { icon: "👛", title: "落とし主からのお礼", text: "届けた財布の持ち主が見つかった。", money: 3 },
  { icon: "📰", title: "良いうわさが広まった", text: "「とてもいい子」と親戚中で評判になっている。", bonus: 0.15 },
  { icon: "⛩️", title: "おみくじが大吉", text: "「金運 思わぬところより来る」と書いてあった。", bonus: 0.12 },
  { icon: "🍀", title: "四つ葉のクローバー", text: "見つけた日から、何をしても調子がいい。", up: { charm: 3, sport: 3, study: 3, people: 3, virtue: 3 } },
];

// 学力で決まる成績。names は 園 / 小学校 / 中学校 / 高校
const STUDY_EVENT = {
  stat: "study",
  icon: "📝",
  names: ["ひらがなチャレンジ", "通知表", "期末テスト", "全国模試"],
  finalName: "大学入試",
  grades: [
    { min: 1.7, label: "S", text: "文句なしの結果。家族みんなで大喜び！", bonus: 0.3 },
    { min: 1.2, label: "A", text: "とても良くできた。親戚にも自慢された。", bonus: 0.2 },
    { min: 0.75, label: "B", text: "しっかり身についている。よくがんばった。", bonus: 0.1 },
    { min: 0.35, label: "C", text: "まずまずの結果。次はもう少し上へ。", bonus: 0 },
    { min: -99, label: "D", text: "「元気がいちばん」となぐさめられた。", bonus: -0.05 },
  ],
};

// 運動力で決まる大会
const SPORT_EVENT = {
  stat: "sport",
  icon: "🏃",
  names: ["かけっこ大会", "運動会", "部活の地区大会", "高校の県大会"],
  finalName: "最後の全国大会",
  grades: [
    { min: 1.7, label: "優勝", text: "ぶっちぎりの1位！会場がわいた。", bonus: 0.3 },
    { min: 1.2, label: "準優勝", text: "あと一歩で優勝。胸を張れる結果だ。", bonus: 0.2 },
    { min: 0.75, label: "入賞", text: "表彰状をもらった。", bonus: 0.1 },
    { min: 0.35, label: "完走", text: "最後まであきらめなかった。", bonus: 0 },
    { min: -99, label: "予選落ち", text: "来年こそは、と心にちかった。", bonus: -0.05 },
  ],
};

// お年玉をくれる人（先頭から順に増えていく）
const GIVERS = [
  "おじいちゃん", "おばあちゃん", "おじさん", "おばさん", "母方の祖父", "母方の祖母",
  "いとこの兄", "いとこの姉", "大おじさん", "大おばさん", "おとなりさん", "町内会長",
  "パン屋さん", "八百屋さん", "父の同僚", "母の友人", "遠い親戚", "もっと遠い親戚",
  "習い事の先輩", "商店街の会長", "友達の祖父", "友達の祖母", "近所の社長", "町の名士",
];
