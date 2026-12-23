# TurboLane — Code & Math Highway Racer

A fun, 100% offline **HTML5 Canvas car racing game** where you dodge traffic, collect coins/nitro, AND sharpen your **Maths + Coding** skills by steering through the right answer gate!

## How to Play
Open `index.html` directly in any browser (works completely offline on laptop & mobile!).

- **Modes:**
  - **Mixed** — Maths + Coding/Tech gates
  - **Maths** — Endless mental math (addition, subtraction, multiplication, division, squares)
  - **Coding** — JS, HTML, CSS, Git, HTTP, Python, SQL & Binary basics
  - **Pure Drive** — Classic endless car dodging when you just want to chill
- **Controls:**
  - **Laptop:** `←` / `→` or `A` / `D` to steer, `Space` for Nitro Boost, `P` to pause
  - **Mobile:** On-screen `◀`, `NITRO`, `▶` buttons or swipe left/right on the road

## Learn Game Dev From This Code
Read the files in this order:
1. `index.html` — Canvas + HUD overlays (start, pause, game over, mistake review)
2. `styles.css` — Arcade layout, glassmorphic overlays, mobile thumb controls
3. `questions.js` — Random mental math generator + Coding quiz bank
4. `audio.js` — Pure Web Audio API sound effects (no MP3 files needed!)
5. `game.js` — Complete 60fps game loop (`requestAnimationFrame` + `dt`), lane steering, fair traffic spawner, hit detection, particles, and `localStorage` high scores
