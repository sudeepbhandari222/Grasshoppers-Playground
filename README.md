# 🦗 Grasshopper's Playground (`GRASSP`)

**A real-time, cross-device multiplayer party game hub built for friends on phones, tablets, and laptops.**

🔗 **Live App:** [grasshoppers-playground.netlify.app](https://grasshoppers-playground.netlify.app)  
⚙️ **Realtime Server:** `https://clubhouse-server.onrender.com`

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, HTML5 Canvas
- **Backend:** Node.js, Express, Socket.IO, TypeScript
- **Hosting:** Netlify (CDN Frontend) + Render (WebSocket Server) + optional Upstash Redis persistence

---

## Core Features

- **Private Rooms & Instant Invite Links:** 5-character room codes (`/?room=CODE`) with automatic host transfer and `localStorage` session tokens so mobile players seamlessly reconnect after switching apps.
- **6 Equipable Squad Characters (`GRASSP`):** Custom character avatars, signature colors, and titles (`GunGun`, `Riviera`, `Aashika`, `Sudeep`, `Sijan`, `Prakriti`), with editable display names for guests.
- **Unified Text Chat & Floating Reactions:** Integrated live chat and animated emoji reactions (`👏`, `😂`, `💀`, `🔥`, `😱`, `❤️`) tailored for mobile portrait and desktop widescreen layouts.
- **Party Cup & Persistent Leaderboard:** Tracks both tonight's session scores and all-time stats across all 3 games.
- **Custom Friend Word Packs:** Host-editable inside-joke words for Sketch and decoy/hint pairs for Imposter, mixed randomly into the word pool.

---

## Games & Modes

### 1. 🎨 Sketch & Guess
- Normalized (`0..1`) HTML5 Canvas pointer/touch stroke streaming so drawings scale crisply between phones and laptops.
- Progressive letter hints, Levenshtein close-guess alerts, and configurable rounds (`1–5`) and timers (`45s–120s`).
- **Sketch Chaos Mode (50% random chance per turn):** *Invisible Ink*, *Tiny Brush*, or *One-Stroke Challenge*.

### 2. 🕵️ Guess the Imposter
- Innocents receive the secret word; the Imposter(s) know their role and receive a related decoy word + category hint.
- Turn-based clue board, timed text-chat debate, live voting, and a last-chance secret-word steal if caught.
- **Imposter Chaos Mode:** Optional toggle adding a 20% random chance that *everyone* in the round is an Imposter.

### 3. 🃏 UNO
- Full 108-card deck supporting 2–10 players simultaneously with auto-reshuffling.
- Configurable `+2` / `+4` draw stacking, Wild color picker, `YELL UNO!` button, and `CATCH!` penalty mechanic.

---

## Architecture Highlights

- **Authoritative Server State:** Per-player state serialization (`serializeSketchForPlayer`, `serializeImposterForPlayer`, `serializeUnoForPlayer`) ensures secret words, Imposter roles, and opponents' UNO hands are never leaked to other clients.
- **Split Cloud Deployment:** Static SPA served globally via Netlify (`netlify.toml`) paired with a stateful Socket.IO Node.js service on Render (`render.yaml`).

---

## Run Locally

```bash
npm install
npm install --prefix server
npm install --prefix client
npm run dev
```

- **Frontend:** `http://localhost:5173`
- **Backend:** `http://localhost:3001`

---

Built by **[Sudeep Bhandari](https://sudeep-portfolio-delta.vercel.app/)**.
