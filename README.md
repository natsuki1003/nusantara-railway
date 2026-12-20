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
