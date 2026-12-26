# cid-tools-twitter-search-commands

Twitter の検索コマンド（`from:` `since:` `min_faves:` など）を、条件の入力から組み立てる Web アプリ（Nuxt 4 / Nuxt UI）。

## 開発

Node.js のバージョンは `.nvmrc` を参照。

```bash
npm ci
npm run dev
```

## 検査

PR にする前に、次を通す（CI と同じ）。

```bash
npm run typecheck
npm test
NITRO_PRESET=cloudflare_module npm run build
```

## 配備

配備先は Cloudflare Workers。設定は `wrangler.jsonc`。
ビルドは `NITRO_PRESET=cloudflare_module npm run build` で、出力は `.output/`。
