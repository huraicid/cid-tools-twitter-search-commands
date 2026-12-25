# cid-tools-twitter-search-commands

Twitter の検索コマンド（`from:` `since:` `min_faves:` など）を、条件の入力から組み立てる Web アプリ（Nuxt 4 / Nuxt UI、Cloudflare Workers）。

共通の作業ルールは huraicid/claude-huraicid-co-ltd の `rules/common.md` に従う。

## 検査
PR にする前に、次を通す（CI と同じ）。
- `npm run typecheck`
- `npm test`
- `NITRO_PRESET=cloudflare_module npm run build`

検索コマンドの生成は `app/utils/search-command.ts` に集めてあり、画面はこの関数だけを呼ぶ。見た目の変更では、この関数とテストを変えない。

## 画面のデザイン
共通ルールは huraicid/claude-huraicid-co-ltd（`rules/common.md`、`design/`）に従う。
デザインの作業では、`frontend-design` → `baseline-ui` の順に使う（手順は共通ルールの `design/policy.md`）。
そのリポジトリが読めないときは、下の要点で進め、PR に「共通ルールを読めなかった」と書く。

**要点（共通ルールの写し）**: 見た目だけを変え、機能・API・データ・認証・設定・依存は変えない。アクセントは 1 画面に 1 色、見せ場は 1 か所。
グラデーション・紫系・頼まれていない動きは使わない。Web フォントは足さない。ライト・ダーク・390px で確認する。マージはしない。

**このアプリ固有の決めごと**
- **配色**: 青緑 1 色。値と別名は `app/assets/css/main.css` の `:root`（ダークは `prefers-color-scheme: dark` で同じ別名を置き換える）。ページ側は別名だけを使い、色の値を直接書かない。
  - 紙 `--paper`（ライト `#F2F4F5` / ダーク `#0F1519`）: ページの背景
  - 面 `--surface`（`#FFFFFF` / `#172027`）: 入力欄・結果欄の地
  - 墨 `--ink`（`#16202A` / `#E6ECEF`）: 本文、補助文は `--muted`、罫線は `--line`
  - 青緑 `--accent`（`#0A6C74` / `#5CC8CF`）: 主ボタン、フォーカス枠、チェックボックス。この 1 色だけ
  - 赤 `--danger`: 入力エラーの文言だけ（意味色）
- **見せ場**: 結果パネル（`.slab`）。生成したコマンドを等幅で大きく出す。ライトは白地、ダークは暗い地で、どちらも画面の配色に従う（ライトでも暗い板にしない）。ほかの部品は罫線と余白で静かに整える。
- **保つ骨組み**: 2 列（左に条件、右に結果。結果は sticky）、狭い画面は縦積み。「最小 ～ 最大」は 1 行にまとめた `fieldset`。`id` / `name` / `data-*` 属性と `aria-label` は、動作や確認で使うので残す。書体はシステムの和文ゴシックで、コマンドと数値だけ等幅（`tabular-nums`）。
- **確認**: 認証の画面はない。ローカルでビルドして `node .output/server/index.mjs` を起動し、Playwright で操作して確かめる（条件を入れて「Generate Search Command」を押し、コマンドが生成されること。不正な値でエラーが出て、コマンドが出ないこと）。
- **PR の前後比較画像**: `claude/design-refresh-images` ブランチ（`shots/` 配下だけ）に置き、本文から `blob/…?raw=true` で貼る。マージ対象に入れない。
