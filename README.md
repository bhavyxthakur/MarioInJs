# 🍄 Super Mario JS

A **Super Mario–style platformer** built entirely with **vanilla JavaScript** and the **Canvas API** — zero dependencies, zero build step, one file to serve.

Jump, stomp goombas, smash `?` blocks, grab coins, and chase the flag in three hand-crafted worlds: **GREEN PLAINS**, **CAVE RUN**, and **SKY FORTRESS**.

> ⚠️ Fan project — not affiliated with Nintendo. Sprites are original pixel art.

---

## 🎮 Play it

**Live (GitHub Pages):** `https://bhavyxthakur.github.io/MarioInJs/` — just push to `main` and the included workflow deploys it automatically.

**Locally:** ES modules require an HTTP server, so open it with any static server:

```bash
# Option 1 — via npm (no install needed, `serve` runs on demand)
npm start

```

Then press **PLAY**. That's it — there are no packages to install.

---

## 🕹️ Controls

| Action | Keys |
| ------ | ---- |
| Move | `←` `→` or `A` `D` |
| Jump | `Space`, `↑`, `W`, or `Z` |
| Pause | `P` or `Esc` |
| Mute | `M` |

Touch devices get on-screen buttons automatically. Jump has **coyote time** and **input buffering** so it feels great.

---

## 🏗️ Project structure

```
.
├── index.html          # Page markup + single ES-module entry point
├── css/
│   └── style.css       # All styling (extracted from index.html)
├── js/                 # ES modules (import/export — no globals)
│   ├── core.js         # Config, constants, shared state, tiny utils
│   ├── audio.js        # WebAudio synth + all sound effects
│   ├── sprites.js      # ASCII-art pixel sprites → offscreen canvases
│   ├── levels.js       # Level definitions + builder + grid compiler
│   ├── entities.js     # Player physics, goomba AI, hazards, goal
│   ├── particles.js    # Particles & floating score text
│   ├── render.js       # All canvas drawing (sky, tiles, actors, menu)
│   ├── input.js        # Keyboard + touch input
│   ├── ui.js           # DOM screens, HUD, banner, level-select cards
│   └── main.js         # Game loop, state machine, module wiring (entry)
├── smoke-test.js       # Headless gameplay test (mocked DOM)
├── package.json        # `npm test` / `npm start`

```

`index.html` loads **only** `js/main.js`; every other module is imported through the dependency graph — a proper ES-module architecture.

### Module dependency graph

```
core.js ─┬─ levels.js ──┬─ render.js
         ├─ particles.js┘      │
         └─ input.js ── entities.js
audio.js ──────────────────────┤
sprites.js ─┬─ particles.js     │
            └─ render.js        │
core + audio + levels ── ui.js  │
all of the above ── main.js ◄───┘
```

---

## 🗺️ Adding your own level

Levels live in `js/levels.js`. Each level is a builder script:

```js
{
  name: 'MY LEVEL', world: 'WORLD 4-1', bg: 'plains', w: 90, stars: 1,
  build(b) {
    b.ground(0, 89);          // ground from column 0 to 89
    b.qblock(10, 8);          // '?' block at column 10, row 8
    b.brick(12, 8, 3);        // 3 bricks starting at (12, 8)
    b.pipe(15, 2);            // pipe of height 2
    b.coins(20, 9, 4);        // 4 coins in a row
    b.goomba(25);             // goomba on the ground at column 25
    b.platform(30, 10, 3);    // stone platform, 3 wide
    b.spikes(40, 2);          // spike hazard
    b.flag(84);               // goal flag
  }
}
```

Builder API: `ground(x0,x1)` · `platform(x,y,w)` · `pipe(x,h)` · `brick(x,y,n)` · `qblock(x,y,n)` · `coins(x,y,n)` · `goomba(x,y?)` · `spikes(x,n)` · `flag(x)`.

Backgrounds: `'plains'` (day), `'cave'` (underground), `'sky'` (sunset). Rows run `0` (top) to `12` (ground). You can add more backgrounds in `js/render.js` (`BGS`).

---

## ✅ Testing

```bash
npm test        # runs the headless smoke test (Node 18+, no install needed)
```

The smoke test mocks the DOM/canvas, boots the game, and verifies real behavior: menu frames, movement, jumping, head-bumps, death, retry, pause, and every level's layout — it will catch a broken level before it reaches players.

A **GitHub Actions CI** workflow runs it automatically on every push and pull request.

---

## 🚀 Deploying to GitHub

1. Create a repo on GitHub and push this folder:
   ```bash
   git init
   git add .
   git commit -m "Super Mario JS — initial commit"
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. In the repo settings: **Settings → Pages → Source → "GitHub Actions"**.
3. The `.github/workflows/pages.yml` workflow deploys `main` automatically on every push.

---

## 📦 Tech notes

- **ES modules** with explicit `import`/`export` — no globals, no bundler.
- **No dependencies** — plain browser APIs (Canvas, WebAudio, DOM events).
- **16:9 canvas** scaled to the viewport with `image-rendering: pixelated`.
- Keyboard **and** touch controls, with coyote-time + jump buffering.
- Classic extras: death spin, flag-pole slide, confetti, screen shake, parallax sky.

## 📄 License

[MIT](./LICENSE) © 2026 Bhavya Thakur
