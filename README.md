# Clubhouse — Private Party Game Hub

A clean, minimalist, mobile-first multiplayer party hub for 2–8+ friends featuring:
- **Private Rooms & Invite Links** (5-character room codes + automatic mobile reconnect)
- **Sketch & Guess** (Touch/mouse canvas, progressive hints, close-guess alerts, Chaos Modifiers)
- **Guess the Imposter** (Secret word for Innocents, decoy word + hint for Imposter, clue turns, chat debate, voting, and last-chance word steal)
- **UNO** (Full 2–8 player deck, `+2`/`+4` stacking house rule, Wild color picker, `UNO!` callout & `CATCH!`)
- **Unified Text Chat + Floating Reactions** & **Persistent Party Cup Leaderboard** + **Custom Friend Word Packs**

---

## Run Locally

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3001`

---

## Free Cloud Hosting (Netlify + Render)

1. **Push this folder to a GitHub repository.**
2. **Deploy Backend on Render (Free):**
   - Create a new **Web Service** on [Render](https://render.com) connected to your repo (it will auto-detect `render.yaml`).
   - Copy your Render service URL (e.g., `https://clubhouse-server.onrender.com`).
3. **Deploy Frontend on Netlify (Free):**
   - Import the repo on [Netlify](https://app.netlify.com) (it will auto-detect `netlify.toml`).
   - Add an environment variable in Netlify:
     - `VITE_SERVER_URL` = `https://clubhouse-server.onrender.com`
   - Deploy and share your Netlify URL with your friends!
