# ヌサンタラ鉄道 / Kereta Nusantara

インドネシアを舞台にした、桃鉄風のすごろくボードゲーム（日本語・インドネシア語）。
Permainan papan ala "Momotetsu" bertema Indonesia (bahasa Jepang & Indonesia).

**遊ぶ / Main:** https://natsuki1003.github.io/nusantara-railway/

- 📱 この端末でみんなで / Main di satu HP（2〜4人）
- 🌐 オンライン対戦 / Main online：部屋コード4文字で別々の端末から / pakai kode room 4 huruf

## ファイル
- `index.html` … 公開されるゲーム本体（`python3 build.py` で src/ から生成）
- `src/engine.js` … ルール（UIなし・同じ操作なら必ず同じ結果）
- `src/data_content.js` … 物件・ご当地イベント・お祭り
- `src/data_map.js` … インドネシア全国のマップ・334駅・1841マス・空港10か所（`python3 meshgen/gen_map5.py 11` で生成。線路・航路・空路はすべて縦と横だけ。元の駅と島は `meshgen/map_src.py`、カード売り場の並びは `gen_map4.py`）
- `src/data_new.js` … 追加した駅の物件・できごとと、出会える土地の人たち89組（`python3 meshgen/gen_data.py` で生成。元の文章は `meshgen/st_new*.txt` `people.txt` `festivals.txt`）
- `src/ui.html` / `src/online.js` … 画面とオンライン対戦
- `src/database.rules.json` … Firebase Realtime Database のセキュリティルール

### 新しい画面（確認版） https://natsuki1003.github.io/nusantara-railway/next/
`python3 build.py` で `next/index.html` を生成（本番の `index.html` は、切り替えるまで旧版のまま固定）。
- `src/next.html` / `src/next.js` … 画面の見た目と操作 ／ `src/map.js` … 地図の描画とカメラ
- `src/art.js` / `src/art2.js` … ゲームの絵（全部コードで描画。art2 は動物・伝統家屋・新しい駅・土地の人たち）
- `src/person.js` … 動く人の絵（社長・お客さん。腕・足・表情を数字で指定）／ `src/stagebg.js` … 食堂・屋台通り・舞台などの背景 ／ `src/festa.js` … お祭りと季節の町のかざり
- `src/dice.js` … 立体サイコロ（WebGL。使えない端末は絵で表示）／ `src/tufilm.js` … トゥユルの変身アニメーション ／ `src/letterart.js` … 絵としての文字とおみくじ4枚（字の形は `python3 lettergen/gen_letters.py` で `src/letters.js` に生成。元の字は Noto CJK JP と Archivo Black、SIL Open Font License）
- `src/art5.js` … 乗り物の前・後ろの絵（地図で向きが変わる） ／ `src/actor.js` … 関節で動く人（体の向き・演技の一覧） ／ `src/coins.js` … コインとお札の動き ／ `src/folkact.js` … 各地の人たちの服・帽子・踊り、社長の制服 ／ `src/soft.js` … 絵をやわらかく曲げて動かす ／ `src/direct.js` … できごと・カードごとの演出
- `src/art6.js` … 品物35種と木の描き直し ／ `src/text4.js` … 2026年12月31日のご意見で足した言葉
- `src/flyoff.js` … 飛ばされる・入れかわる・ワープする動きと、まっかトゥユルが線路を走る動き（地図の上） ／ `src/debt.js` … 借金のときに手放す物件を選ぶリスト、増築した物件の絵、農業・漁業の札 ／ `src/text5.js` … 2026年12月31日の夜のご意見で足した言葉
- `src/sound.js` … 効果音と音楽（音のファイルは使わず、計算で作る） ／ `src/tunes.js` … 7つの地方の曲 ／ `src/cues.js` … どの場面でどの音を鳴らすか・地方ごとの曲・音のオンとオフ
- `src/art3.js` / `src/art4.js` … 駅の絵の描き直し（208駅。土地の人・名産・家がある小さな場面）／ `src/cards.js` … カードと小物の絵 ／ `src/propic.js` … 物件の絵（名前から選ぶ）
- `src/water.js` … 川・湖・橋 ／ `src/season.js` … 月ごとの景色と、駅で手をふる土地の人
- `src/title.js` … タイトル画面 ／ `src/result.js` … 決算と結果発表の画面 ／ `src/scenes.js` / `src/places.js` … できごとの場面
- `src/life.js` … 地図の上の動き（船・飛行機・鳥・イルカ・雲・火山の煙）／ `src/fx.js` … サイコロ・カード・コインなどの演出／ `src/paint.js` … 絵の仕上げ（陰影・輪郭・質感）／ `src/scenes.js` … できごとの場面と変身の演出
- **場面の絵（1枚のキャンバスに、背景・人・動きまで場面ごとに専用で描く）**：`src/show.js` … 描く仕組み（形・人の体・表情・読み込みの遅い端末では自動で軽くする）／ `src/show_kit.js` … 筆と小道具（木・花火・社長の体など）／ `src/show_f*.js` … お祭り56 ／ `src/show_p*.js` … 土地の人たち89 ／ `src/show_e*.js` … 「?」マスのできごと28・毎月のニュース14・季節 ／ `src/show_z.js` … お祭りや出会いで、社長がいっしょにする動き ／ `src/show_t*.js` … トゥユルの6つの姿と、いたずらの場面 ／ `src/show_c*.js` … カード・物件・到着・表彰式・タイトルの絵 ／ `src/showlink.js` … どのできごとで、どの場面を出すか
- `src/show_l1.js`・`show_l2.js`・`show_l3.js`：町のできごと（場所・さかなや道具・動き）。どの町で何を見せるかは `src/data_localact.js` の1行ずつ
- `src/festmap.js`：地図の上の、その月のお祭りの小さな舞台（お祭りの場面をそのまま動かす）
- `src/data_tidy.js`：地図の飾りが重ならないように動かす量。`tools/tidy_map.py` が作る
- `src/tutorial.js` … 2〜3分の遊び方体験
- `src/text.js` / `src/text2.js` / `src/text3.js` / `src/data_feat_id.js` … 日本語・インドネシア語の文章
- テスト用URL：`?net=local`（サーバーなしで2画面対戦）、`?as=2`（同じブラウザーで2人目として参加）
