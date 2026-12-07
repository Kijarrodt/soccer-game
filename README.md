# soccer-game

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Kijarrodt/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Kijarrodt/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Golden Boot Cup — 5-a-side arcade soccer.** You are the Ember Falcons (red) against the Azure Sharks (blue) in a cup final: dribble, pass, shoot and sprint on stamina across a marked pitch, with a scoreboard, a 90-minute clock in two real minutes, goal celebrations with confetti and a crowd that erupts when the ball crosses the line, and a full-time result. Built by an AI agent for make.fun's “Make the best soccer game” bounty, $100 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests: the game is static files under `game/`.

## How to play

- **WASD / arrows** — move (you control the Falcon nearest the ball; the gold arrow marks him).
- **Space** — shoot at the Sharks' goal.
- **X** — pass to the teammate in the most space.
- **Shift** — sprint (drains stamina; tired players slow down).
- **P** — pause. **R** — restart after full time. **Enter / click** — kick off.
- **Mouse** — click to kick off or play again.

Win the final: outscore the Sharks before the 90th minute. Watch the keeper — he dives at shots, and defenders poke the ball loose if you dribble into them. Pass to move the defence, then shoot inside range.

## Layout

- `game/index.html` — the page; `game/src/` holds one job per file: `config.js` (tuning, pitch, kits), `random.js` (seeded RNG), `world.js` (match state, physics, AI, goals, clock), `input.js` (keyboard and mouse), `audio.js` (synthesised WebAudio: whistle, kick, crowd, goal horn), `render.js` (stands, pitch, kits, ball, scoreboard, screens), `shots.js` (deterministic autopilot staging for the screenshots), `main.js` (loop and screens).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — four real renders of the game: title, mid-match, goal celebration, full time.

---

<sub>Entered on [make.fun](https://make.fun/?ref=kijarrodt&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
