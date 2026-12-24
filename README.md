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
- `src/data_map.js` … マップ（`meshgen/gen_mesh3.py` で生成）
- `src/ui.html` / `src/online.js` … 画面とオンライン対戦
- `src/database.rules.json` … Firebase Realtime Database のセキュリティルール

### 新しい画面（確認版） https://natsuki1003.github.io/nusantara-railway/next/
`python3 build.py` で `next/index.html` を生成（本番の `index.html` は、切り替えるまで旧版のまま固定）。
- `src/next.html` / `src/next.js` … 画面の見た目と操作 ／ `src/map.js` … 地図の描画とカメラ
- `src/art.js` … ゲームの絵（全部コードで描画）／ `src/paint.js` … 絵の仕上げ（陰影・輪郭・質感）／ `src/scenes.js` … できごとの場面と変身の演出
- `src/tutorial.js` … 2〜3分の遊び方体験
- `src/text.js` / `src/text2.js` / `src/data_feat_id.js` … 日本語・インドネシア語の文章
- テスト用URL：`?net=local`（サーバーなしで2画面対戦）、`?as=2`（同じブラウザーで2人目として参加）
