# Club Rivera

**Play Live:** https://club-rivera.rivera-studio.workers.dev

A Jackbox-style, dual-screen **64-bit pixel-art Texas Hold'em** game by **Rivera Studio** — built with **PixiJS v8**, **Web Audio API**, and **Cloudflare Workers + Durable Objects**.

## Features
- **Host TV Screen (PixiJS v8):** Obsidian Vault & Gold Leaf casino room, mahogany wood rail, emerald felt table, animated **DEALER-64** CRT-head dealer sprite with green visor & crimson bowtie, physical stacked pot chips, QR code room join, and floating showdown emotes.
- **Phone Controller:** Join with a 4-letter room code, pick a pixel avatar, **tap-to-peek** private hole cards, and toss **physical pixel poker chips** (`$10`, `$25`, `$100`, `$500`) to bet.
- **Speakeasy Noir Soundtrack:** Built-in 1920s smoky C-minor Vegas jazz synthesizer (Web Audio API) with room reverb, vinyl crackle, and tactile casino SFX.
- **Real-Time Multiplayer:** Cloudflare Durable Objects (`PokerRoom`) manage WebSocket rooms, full 7-card Texas Hold'em hand evaluation, blinds, betting rounds, and private card isolation.

## Run Locally
```bash
npm install
npm run dev
```
Open `http://localhost:5173` on your laptop to **Host**, then open the join URL in additional tabs (or on your phone over local Wi-Fi) to play!

## Deploy to Cloudflare Workers
```bash
npx wrangler login
npm run deploy
```
