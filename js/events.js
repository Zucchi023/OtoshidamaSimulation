// 出来事の一覧。money と cost には年齢ごとの物価（config.js の costRate）がかかる。

// ばったりイベント（行動のあとに起きる）
// choices: cost=払う額 / up=能力 / money=もらう額 / text=結果
//   gift, luck, study, sport は今年だけの効果（shop.js と同じ意味）
//   risk を書くと、その確率(chance)で失敗して risk の結果になる
const HAPPENINGS = [
  { min: 5, max: 12, icon: "🍬", title: "駄菓子屋の前で", text: "友達が財布を忘れて、しょんぼりしている。", choices: [
    { label: "おごってあげる", cost: 200, up: { people: 8, virtue: 5 }, text: "ふたりで食べたお菓子は最高だった！" },
    { label: "半分こする", cost: 100, up: { people: 6 }, text: "半分でも、とてもよろこんでくれた。" },
    { label: "また今度にする", up: { study: 2 }, text: "今日はまっすぐ帰って宿題をした。" }] },
  { min: 5, max: 10, icon: "🎈", title: "風船くばり", text: "着ぐるみのクマが風船をくれると言っている。", choices: [
    { label: "いっしょに踊る", up: { charm: 6, sport: 3 }, text: "通りがかりの人から拍手をもらった。" },
    { label: "友達の分ももらう", up: { people: 6 }, text: "みんなで風船を持って帰った。" }] },
  { min: 5, max: 9, icon: "🧸", title: "クレーンゲーム", text: "大きなぬいぐるみが、今にも落ちそうだ。", choices: [
    { label: "勝負する！", cost: 300, up: { charm: 16 }, text: "一発でとれた！店中の注目を集めた。", risk: { chance: 0.45, up: { charm: 2 }, text: "あと少しだったのに…。" } },
    { label: "見ているだけ", up: { study: 2 }, text: "アームの動きをじっくり観察した。" }] },
  { min: 5, max: 12, icon: "🐈", title: "迷いネコ", text: "電柱のはり紙とそっくりなネコがいる。", choices: [
    { label: "エサで気をひく", cost: 200, money: 900, up: { virtue: 7 }, text: "無事につかまえて、飼い主からお礼をもらった！", risk: { chance: 0.3, up: { virtue: 4 }, text: "エサだけ食べて逃げられた。" } },
    { label: "追いかける", up: { sport: 6 }, text: "逃げられたけれど、足が速くなった気がする。" }] },
  { min: 5, max: 18, icon: "👛", title: "道ばたの小銭", text: "自動販売機の下で何かが光っている。", choices: [
    { label: "交番に届ける", up: { virtue: 9 }, text: "おまわりさんにほめられた。" },
    { label: "お店の人にわたす", money: 300, up: { people: 3 }, text: "「正直だね」と、お手伝いのおだちんをくれた。" }] },
  { min: 5, max: 18, icon: "🥤", title: "のどがカラカラ", text: "よく歩いた帰り道。ジュースが飲みたい。", choices: [
    { label: "みんなの分も買う", cost: 400, up: { people: 10, charm: 5 }, text: "その場がパーティーみたいになった。" },
    { label: "水を飲む", up: { sport: 3 }, text: "やっぱり水がいちばん。" }] },
  { min: 6, max: 14, icon: "🎆", title: "夏祭り", text: "屋台の明かりがずらりとならんでいる。", choices: [
    { label: "思いきり遊ぶ", cost: 600, up: { charm: 10, people: 10 }, text: "金魚すくいも射的も大活躍！" },
    { label: "わたあめだけ買う", cost: 200, up: { charm: 6 }, text: "顔より大きいわたあめで写真をとった。" },
    { label: "片付けを手伝う", money: 400, up: { virtue: 4 }, text: "町内会長さんがおだちんをくれた。" }] },
  { min: 7, max: 12, icon: "🃏", title: "カードの交換会", text: "キラキラのカードが流行している。", choices: [
    { label: "新しいパックを買う", cost: 500, up: { people: 18 }, text: "レアカードが出た！教室の人気者に。", risk: { chance: 0.5, up: { people: 6 }, text: "ふつうのカードだったけれど、交換で盛り上がった。" } },
    { label: "手持ちで交換する", up: { people: 5, study: 2 }, text: "かけひきを覚えた。" }] },
  { min: 7, max: 15, icon: "📕", title: "本屋さんで", text: "ずっと読みたかったシリーズがそろっている。", choices: [
    { label: "まとめて買う", cost: 800, up: { study: 18 }, text: "夢中で読み終えた。物知りになった。" },
    { label: "1冊だけ買う", cost: 300, up: { study: 8 }, text: "大切に何度も読み返した。" },
    { label: "図書館で借りる", up: { study: 4 }, text: "予約の順番がやっと回ってきた。" }] },
  { min: 8, max: 18, icon: "💸", title: "お金を貸して", text: "友達が「来週返すから」と手を合わせている。", choices: [
    { label: "貸してあげる", cost: 500, money: 900, up: { people: 8 }, text: "約束どおり、お礼つきで返ってきた！", risk: { chance: 0.35, up: { people: 4 }, text: "まだ返ってこない…。でも仲は良くなった。" } },
    { label: "ことわる", up: { study: 3 }, text: "「お金の貸し借りはしない」と決めた。" }] },
  { min: 5, max: 18, icon: "🎁", title: "家族の誕生日", text: "もうすぐ家族の誕生日だ。", choices: [
    { label: "ケーキとプレゼント", cost: 1000, up: { charm: 12, virtue: 14 }, text: "うれし泣きされて、こちらまで泣きそうになった。" },
    { label: "小さな花を買う", cost: 300, up: { virtue: 10 }, text: "テーブルがぱっと明るくなった。" },
    { label: "手紙を書く", up: { charm: 4 }, text: "額に入れて飾ってくれた。" }] },
  { min: 5, max: 18, icon: "🏪", title: "くじ引きキャンペーン", text: "買い物をすると、くじが1回引けるらしい。", choices: [
    { label: "買ってくじを引く", cost: 700, money: 2200, text: "1等！ 賞金をもらった！", risk: { chance: 0.6, up: { people: 4 }, text: "ハズレのティッシュをみんなで分けた。" } },
    { label: "素通りする", up: { virtue: 2 }, text: "むだづかいしなかった自分をほめた。" }] },
  { min: 5, max: 18, icon: "🧓", title: "重い荷物", text: "坂道で、おばあさんが荷物を持って休んでいる。", choices: [
    { label: "タクシーをよぶ", cost: 600, up: { virtue: 16, people: 5 }, text: "ご近所中のうわさになった。" },
    { label: "家まで運ぶ", up: { virtue: 8, sport: 3 }, text: "何度も頭を下げられた。" }] },
  { min: 10, max: 18, icon: "🎤", title: "カラオケのさそい", text: "クラスのみんなでカラオケに行くらしい。", choices: [
    { label: "全力で歌う", cost: 600, up: { charm: 10, people: 12 }, text: "アンコールまでもらった！" },
    { label: "家で歌の練習をする", up: { charm: 4 }, text: "次こそは、と発声練習をした。" }] },
  { min: 10, max: 18, icon: "👟", title: "くつに穴があいた", text: "大会の前の日に、くつが破れてしまった。", choices: [
    { label: "良いくつを買う", cost: 1200, up: { sport: 22 }, text: "体が軽い！自己ベストが出た。" },
    { label: "安いくつを買う", cost: 400, up: { sport: 9 }, text: "すぐに足になじんだ。" },
    { label: "テープで直す", up: { sport: 2, virtue: 2 }, text: "物を大事にする心が育った。" }] },
  { min: 7, max: 18, icon: "🚴", title: "自転車がパンクした", text: "出かける直前に、タイヤがぺしゃんこ。", choices: [
    { label: "お店で直す", cost: 400, up: { people: 8, study: 3 }, text: "店主が直し方のコツまで教えてくれた。" },
    { label: "走っていく", up: { sport: 6 }, text: "汗だくで、なんとか間に合った。" }] },
  { min: 8, max: 18, icon: "📷", title: "町の写真コンテスト", text: "賞金つきの写真コンテストが開かれている。", choices: [
    { label: "カメラを借りて応募", cost: 500, money: 2500, up: { charm: 6 }, text: "みごと金賞！賞金をもらった！", risk: { chance: 0.6, up: { charm: 5 }, text: "落選したけれど、良い写真がとれた。" } },
    { label: "モデルになる", up: { charm: 6 }, text: "友達の写真に写った。なかなかの写り。" }] },
  { min: 13, max: 18, icon: "💌", title: "くつ箱に手紙", text: "名前のない手紙が入っていた。", choices: [
    { label: "おしゃれして会いに行く", cost: 800, up: { charm: 20 }, text: "相手は後輩。「あこがれです」と言われた。", risk: { chance: 0.3, up: { people: 10 }, text: "友達のいたずらだった。みんなで大笑い。" } },
    { label: "返事を書く", up: { study: 4, charm: 3 }, text: "言葉を選ぶのに3日かかった。" }] },
  { min: 13, max: 18, icon: "🎮", title: "新作ゲームの発売日", text: "店の前に長い行列ができている。", choices: [
    { label: "買ってみんなで遊ぶ", cost: 1500, up: { people: 26 }, text: "毎日のように友達が集まった。" },
    { label: "遊んだあとに売る", cost: 1500, money: 1100, up: { people: 10 }, text: "遊びつくして、買取店に持っていった。" },
    { label: "がまんして勉強する", up: { study: 6 }, text: "机に向かう自分が少しほこらしい。" }] },
  { min: 13, max: 18, icon: "📱", title: "動画をとろう", text: "友達が「絶対に人気が出る」と言っている。", choices: [
    { label: "道具をそろえる", cost: 1000, money: 3200, up: { charm: 10, people: 8 }, text: "本当に大人気に！広告のお金が入った。", risk: { chance: 0.6, up: { charm: 5, people: 5 }, text: "再生数は12回。でも楽しかった。" } },
    { label: "出演だけする", up: { charm: 6 }, text: "カメラの前でも笑えるようになった。" }] },
  { min: 5, max: 18, icon: "🌧️", title: "突然の大雨", text: "駅前で、傘がなくて困っている人がいる。", choices: [
    { label: "傘を買ってわたす", cost: 400, up: { virtue: 14 }, text: "「この恩は忘れません」と言われた。" },
    { label: "いっしょに雨宿り", up: { people: 6 }, text: "話してみると、遠い親戚だった！" },
    { label: "走って帰る", up: { sport: 5 }, text: "びしょぬれで笑いながら帰った。" }] },
  { min: 6, max: 18, icon: "🔮", title: "道ばたの占い師", text: "「あなた、金運の相が出ていますよ」", choices: [
    { label: "開運の石を買う", cost: 700, luck: 0.6, text: "今年は当たりのポチ袋が増えそうだ！" },
    { label: "手相だけ見てもらう", cost: 200, luck: 0.2, text: "たしかに金運の線がある。" },
    { label: "ていねいにことわる", up: { virtue: 3 }, text: "自分の運は自分でつくる。" }] },
  { min: 5, max: 18, icon: "📞", title: "親戚からの電話", text: "「久しぶりに顔が見たいねえ」と言っている。", choices: [
    { label: "手土産を持って行く", cost: 900, gift: 0.08, up: { people: 10 }, text: "「お正月は楽しみにしてて」と言われた！" },
    { label: "電話で長話をする", up: { people: 6, charm: 2 }, text: "昔話にたくさん笑った。" }] },
  { min: 9, max: 18, icon: "🧾", title: "テストの前日", text: "友達が「予想問題集」を見つけてきた。", choices: [
    { label: "買ってやりこむ", cost: 700, study: 0.4, up: { study: 8 }, text: "予想が的中しそうな気がする！" },
    { label: "早く寝る", up: { sport: 3, study: 2 }, text: "すっきり起きられた。" }] },
  { min: 8, max: 18, icon: "🥇", title: "大会の前日", text: "近所の整体の先生が声をかけてくれた。", choices: [
    { label: "体をほぐしてもらう", cost: 700, sport: 0.4, up: { sport: 8 }, text: "体が羽のように軽い！" },
    { label: "自分でストレッチ", up: { sport: 4 }, text: "入念に体をのばした。" }] },
  { min: 7, max: 18, icon: "🏚️", title: "物置の大そうじ", text: "おじいちゃんの物置で古いおもちゃを見つけた。", choices: [
    { label: "鑑定に出す", cost: 300, money: 1800, text: "コレクターが高く買ってくれた！", risk: { chance: 0.5, money: 200, text: "ほとんど値段がつかなかった。" } },
    { label: "きれいにして返す", up: { virtue: 8 }, text: "おじいちゃんの目が少年のように光った。" }] },
  { min: 10, max: 18, icon: "🎗️", title: "街頭募金", text: "大きな声で募金をよびかけている人たちがいる。", choices: [
    { label: "思いきって入れる", cost: 1000, up: { virtue: 24 }, text: "胸に赤い羽根をつけてもらった。" },
    { label: "少しだけ入れる", cost: 200, up: { virtue: 7 }, text: "気持ちが少しあたたかくなった。" },
    { label: "よびかけを手伝う", up: { virtue: 4, charm: 3 }, text: "大きな声が出せるようになった。" }] },
  { min: 5, max: 9, icon: "🦷", title: "歯がぐらぐら", text: "今にも抜けそうな歯がある。", choices: [
    { label: "歯ブラシを新しくする", cost: 200, up: { charm: 8 }, text: "ぴかぴかの笑顔になった。" },
    { label: "えいっと抜く", money: 500, up: { charm: 3 }, text: "まくらの下に入れたら、お小遣いになっていた！" }] },
  { min: 12, max: 18, icon: "🍔", title: "部活の帰り道", text: "後輩が「おなかがすいた…」とつぶやいた。", choices: [
    { label: "みんなにごちそうする", cost: 900, up: { people: 18, charm: 4 }, text: "「一生ついていきます！」と言われた。" },
    { label: "おにぎりを分ける", up: { people: 6 }, text: "ひと口ずつでも、なぜかおなかいっぱい。" }] },
  { min: 5, max: 18, icon: "🛍️", title: "大安売り", text: "ずっとほしかった物が半額になっている。", choices: [
    { label: "運動用品を買う", cost: 500, up: { sport: 14 }, text: "練習が楽しくなった。" },
    { label: "学用品を買う", cost: 500, up: { study: 14 }, text: "新品のノートに書くのは気持ちがいい。" },
    { label: "買わずに帰る", up: { virtue: 2 }, text: "本当に必要か、よく考えた。" }] },
];

// ふだんの出来事（毎年1つ）。up は能力の変化。
const LIFE_EVENTS = [
  { min: 5, max: 6, icon: "🌰", title: "どんぐり名人", text: "園でいちばん大きなどんぐりを見つけた。", up: { virtue: 3 } },
  { min: 5, max: 6, icon: "🎨", title: "似顔絵をプレゼント", text: "おじいちゃんの似顔絵を描いて、玄関に飾ってもらった。", up: { charm: 4 } },
  { min: 5, max: 6, icon: "🛝", title: "すべり台の主", text: "公園のすべり台で新しい友達ができた。", up: { people: 4 } },
  { min: 5, max: 6, icon: "🎭", title: "おゆうぎ会の主役", text: "セリフは一言だけ。でも会場でいちばんの拍手。", up: { charm: 5 } },
  { min: 5, max: 7, icon: "🚲", title: "補助輪が外れた", text: "何度も転んで、ついに自転車に乗れるようになった。", up: { sport: 4 } },
  { min: 7, max: 9, icon: "🦷", title: "前歯が抜けた", text: "すき間のある笑顔が、親戚に大好評だった。", up: { charm: 4 } },
  { min: 7, max: 9, icon: "✖️", title: "九九を全部言えた", text: "おふろで毎日となえた成果が出た。", up: { study: 5 } },
  { min: 7, max: 12, icon: "🪲", title: "夏休みの大発見", text: "大きなカブトムシをつかまえて、図鑑で調べつくした。", up: { study: 4 } },
  { min: 7, max: 12, icon: "🍛", title: "給食のおかわり王", text: "じゃんけんに勝ち続け、クラスで一目置かれた。", up: { people: 4 } },
  { min: 7, max: 12, icon: "🐇", title: "生き物係", text: "休みの日もウサギのお世話を続けた。", up: { virtue: 4 } },
  { min: 7, max: 12, icon: "🤸", title: "逆上がりができた", text: "手のマメは努力のあかし。", up: { sport: 5 } },
  { min: 7, max: 12, icon: "🏰", title: "ひみつ基地", text: "友達とつくった基地は、大人には教えない。", up: { people: 5 } },
  { min: 10, max: 12, icon: "🚌", title: "修学旅行", text: "まくら投げで、普段話さない子とも仲良くなった。", up: { people: 5 } },
  { min: 10, max: 12, icon: "🎺", title: "鼓笛隊のリーダー", text: "先頭を歩いて、町中の人に手をふった。", up: { charm: 4, people: 2 } },
  { min: 13, max: 15, icon: "🎼", title: "合唱コンクール", text: "クラスの心がひとつになった。", up: { people: 4, charm: 2 } },
  { min: 13, max: 15, icon: "🌙", title: "深夜ラジオにはまる", text: "寝不足だけれど、話のネタは増えた。", up: { charm: 4 } },
  { min: 13, max: 15, icon: "😤", title: "反抗期", text: "ぶっきらぼうになったが、新しい友達が増えた。", up: { charm: -4, people: 8 } },
  { min: 13, max: 15, icon: "👔", title: "職場体験", text: "働くことの大変さを知った。", up: { virtue: 4, study: 2 } },
  { min: 13, max: 18, icon: "📏", title: "背が伸びた", text: "久しぶりに会った親戚に驚かれた。", up: { sport: 4 } },
  { min: 13, max: 18, icon: "📚", title: "図書室の常連", text: "司書さんにおすすめの本を教えてもらった。", up: { study: 4 } },
  { min: 16, max: 18, icon: "🎪", title: "文化祭", text: "クラスの出し物に長い行列ができた。", up: { people: 4, charm: 2 } },
  { min: 16, max: 18, icon: "💺", title: "席をゆずった", text: "電車でおばあさんにお礼を言われた。", up: { virtue: 5 } },
  { min: 16, max: 18, icon: "🧭", title: "進路を考える", text: "自分の未来を、初めて真剣に考えた。", up: { study: 5 } },
  { min: 16, max: 18, icon: "🚉", title: "ひとり旅", text: "知らない町で、知らない人に助けられた。", up: { people: 3, virtue: 3 } },
  { min: 5, max: 18, icon: "❄️", title: "雪だるま作り", text: "近所の子たちと大きな雪だるまを作った。", up: { people: 3 } },
  { min: 5, max: 18, icon: "🤧", title: "かぜをひいた", text: "3日間寝こんだ。健康のありがたみを知った。", up: { sport: -3, virtue: 4 } },
];

// お財布の出来事（毎年1つ）。money がマイナスなら出費。足りないときは払える分だけ払う。
const MONEY_EVENTS = [
  { min: 5, max: 18, icon: "🎂", title: "誕生日のお祝い", text: "おじいちゃんから特別なお小遣いをもらった。", money: 1200 },
  { min: 5, max: 18, icon: "👵", title: "内緒のお小遣い", text: "おばあちゃんが「内緒だよ」とにぎらせてくれた。", money: 900 },
  { min: 5, max: 12, icon: "🪥", title: "虫歯がゼロ", text: "歯医者さんにほめられて、ごほうびをもらった。", money: 700 },
  { min: 5, max: 18, icon: "🧥", title: "上着のポケット", text: "去年の上着から、忘れていたお札が出てきた！", money: 800 },
  { min: 7, max: 18, icon: "📦", title: "いらない物が売れた", text: "遊ばなくなったおもちゃに買い手がついた。", money: 1000 },
  { min: 7, max: 18, icon: "🐖", title: "500円玉貯金", text: "こつこつ貯めた貯金箱がいっぱいになった。", money: 1500 },
  { min: 10, max: 18, icon: "📈", title: "値上げ交渉", text: "グラフを見せて説明したら、家族が感心した。", money: 1400, up: { study: 2 } },
  { min: 5, max: 18, icon: "🪟", title: "窓ガラスを割った", text: "ボールが当たってしまった。お小遣いで弁償だ。", money: -900, up: { virtue: 4 } },
  { min: 5, max: 12, icon: "🧸", title: "おもちゃの衝動買い", text: "気づいたらレジに並んでいた。", money: -600, up: { charm: 3 } },
  { min: 7, max: 18, icon: "💦", title: "水たまりに落とした", text: "大事な物がびしょぬれ。修理代がかかった。", money: -1000 },
  { min: 7, max: 18, icon: "🎁", title: "誕生日ラッシュ", text: "友達の誕生日が今月だけで4人。", money: -1000, up: { people: 8 } },
  { min: 5, max: 18, icon: "🕳️", title: "ポケットに穴", text: "小銭がどこかへ消えていた…。", money: -500 },
  { min: 10, max: 18, icon: "🍰", title: "甘い物の食べすぎ", text: "毎日の買い食いが、ちりも積もっていた。", money: -900, up: { charm: 4 } },
  { min: 13, max: 18, icon: "🎫", title: "推しのライブ", text: "チケットもグッズも買った。後悔はない。", money: -1500, up: { charm: 4, people: 5 } },
  { min: 13, max: 18, icon: "💇", title: "イメージチェンジ", text: "思いきって髪型も服も変えた。", money: -1200, up: { charm: 9 } },
  { min: 16, max: 18, icon: "🛵", title: "原付の免許をとった", text: "行ける場所がぐんと広がった。", money: -1400, up: { people: 9 } },
];

// 徳が高いほど起きやすい良い出来事。bonus はお年玉の倍率、luck は当たり袋の確率。
const LUCKY_EVENTS = [
  { icon: "🎰", title: "福引で大当たり", text: "商店街の福引で、金色の玉が出た！", money: 3500 },
  { icon: "👵", title: "お礼をもらった", text: "前に助けたおばあさんが、お礼を持ってきてくれた。", money: 2500 },
  { icon: "👛", title: "落とし主からのお礼", text: "届けた財布の持ち主が見つかった。", money: 2500 },
  { icon: "📰", title: "良いうわさが広まった", text: "「とてもいい子」と親戚中で評判になっている。", bonus: 0.15 },
  { icon: "⛩️", title: "おみくじが大吉", text: "「金運 思わぬところより来る」と書いてあった。", bonus: 0.12 },
  { icon: "🍀", title: "四つ葉のクローバー", text: "見つけた日から、何をしても調子がいい。", up: { charm: 4, sport: 4, study: 4, people: 4, virtue: 4 } },
  { icon: "🌈", title: "二重の虹", text: "いいことが起きる前ぶれかもしれない。", luck: 1 },
  { icon: "🐍", title: "白いヘビを見た", text: "見ると金運が上がるらしい。", luck: 0.7, money: 800 },
  { icon: "🌠", title: "流れ星にお願い", text: "3回言えた！ 何をお願いしたかは秘密。", luck: 0.8 },
  { icon: "🏅", title: "町から表彰された", text: "日ごろの行いが認められた。", money: 2000, bonus: 0.08 },
  { icon: "👴", title: "おじさんの昇進", text: "「今年は期待していいぞ」と肩をたたかれた。", bonus: 0.2 },
  { icon: "🍵", title: "茶柱が立った", text: "朝からなんだか、ついている。", bonus: 0.07, money: 600 },
  { icon: "🐢", title: "助けたカメのお礼", text: "海辺で助けたカメが、きれいな貝をくれた。", money: 1800, up: { virtue: 5 } },
];

// 学力で決まる成績。names は 園 / 小学校 / 中学校 / 高校。money はごほうびのお小遣い
const STUDY_EVENT = {
  stat: "study",
  icon: "📝",
  names: ["ひらがなチャレンジ", "通知表", "期末テスト", "全国模試"],
  finalName: "大学入試",
  grades: [
    { min: 1.7, label: "S", text: "文句なしの結果。家族みんなで大喜び！", bonus: 0.3, money: 2000 },
    { min: 1.2, label: "A", text: "とても良くできた。親戚にも自慢された。", bonus: 0.2, money: 1200 },
    { min: 0.75, label: "B", text: "しっかり身についている。よくがんばった。", bonus: 0.1, money: 600 },
    { min: 0.35, label: "C", text: "まずまずの結果。次はもう少し上へ。", bonus: 0, money: 200 },
    { min: -99, label: "D", text: "「元気がいちばん」となぐさめられた。", bonus: -0.05 },
  ],
};

// 運動力で決まる大会。money は賞金
const SPORT_EVENT = {
  stat: "sport",
  icon: "🏃",
  names: ["かけっこ大会", "運動会", "部活の地区大会", "高校の県大会"],
  finalName: "最後の全国大会",
  grades: [
    { min: 1.7, label: "優勝", text: "ぶっちぎりの1位！会場がわいた。", bonus: 0.3, money: 2000 },
    { min: 1.2, label: "準優勝", text: "あと一歩で優勝。胸を張れる結果だ。", bonus: 0.2, money: 1200 },
    { min: 0.75, label: "入賞", text: "表彰状をもらった。", bonus: 0.1, money: 600 },
    { min: 0.35, label: "完走", text: "最後まであきらめなかった。", bonus: 0, money: 200 },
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
