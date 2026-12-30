# Startup Kalesh

**One Sprint. 100 Bugs. Zero Sleep.** A 3D arcade office-survival comedy for the browser.
Pick one of six employees and a difficulty, then survive a two-minute shift. See [CHANGELOG.md](CHANGELOG.md) for what changed in 1.1.

## Play

**Easiest:** open `startup-kalesh.html` in a browser (create it with `npm run standalone`).
It is a single file with no network requests, so you can send it to a friend.

**From source** (Node 20.19+ or 22.12+):

```bash
npm install
npm run dev                 # http://localhost:5173
npm run dev -- --host       # also reachable from a phone on the same Wi-Fi
```

## Build

```bash
npm run build        # type-check + production build in dist/
npm run preview      # serve dist/ locally
npm run standalone   # one self-contained startup-kalesh.html
```

`dist/` uses relative paths: upload it to any static host (Netlify, Vercel, GitHub Pages, itch.io).

## Controls

| Action | Desktop | Mobile |
|---|---|---|
| Move | WASD / arrows | Joystick |
| Interact | E | ✋ button |
| Use StackOverflow | Q | 📚 button |
| Character ability | F | ability button |
| Camera | Drag to rotate, scroll to zoom | Drag to rotate, pinch to zoom |
| Pause | Esc | ⏸ |

## Project structure

```
src/
  App.tsx, main.tsx, styles.css
  game/
    Scene.tsx            3D actors: manager, coworkers, markers, power-ups, alarm
    world.ts             per-frame positions and camera state
    player/              movement, input, character rig, character registry
    environment/         office geometry, layout/stations, camera
    tasks/               task definitions
    events/              chaos event definitions and writing
    systems/             balance config, scoring, titles, badges
    physics/             circle-vs-box collision and A* pathfinding
  store/                 game simulation (gameStore) and settings
  ui/  screens/ hud/ popups/   menus, HUD, mini-games, event popups
  hooks/  audio/  utils/
tests/                   unit tests and browser tests
scripts/standalone.mjs
```

## Changes from the preferred stack

- **Rapier → own 2D collision** (`game/physics`). The office is flat and static; a physics engine would add a large WASM download for nothing.
- **Howler → Web Audio synthesis** (`audio/sound.ts`). All sounds and music are generated in code, so there are no audio files or licences.
- **No 3D model files.** Everything is built from primitives; the static office is merged into one mesh.

## Extending

- **Balance:** per difficulty in `game/systems/difficulty.ts`, shared numbers in `config.ts`.
- **New task:** `game/tasks/taskDefs.ts`; new interactions go in `ui/popups/minigames.tsx`. Set `floor` to the fastest a person can finish it at each level.
- **New event:** `game/events/eventDefs.ts`, its interaction in `ui/popups/eventGames.tsx`, and register it in `Popups.tsx`.
- **New character:** `game/player/characters.ts`; its ability is a case in `useAbility` in the store.
- **Sprint theme / achievement / daily goal:** `modifiers.ts`, `achievements.ts`, `daily.ts` in `game/systems/`.
- **Online leaderboard:** replace the functions in `utils/leaderboard.ts`.

## Tests

```bash
npm test              # 71 rule, balance, character, event and progression tests
npm run test:e2e      # browser tests; needs Google Chrome, takes about 6 minutes
DIFFICULTY=nightmare node tests/playthrough.mjs   # one real-input shift
```

## Testing checklist

Automated:

- ✅ Menus, difficulty and character selection (kept after reload), daily challenge, achievement gallery
- ✅ All 9 mini-games at all 3 levels; all 15 events at Normal and Nightmare level
- ✅ Events never repeat in a shift; time limits are always achievable; queue never holds duplicates
- ✅ Game-over and victory conditions, scoring, restart, personal bests, achievements
- ✅ Full shifts with real keyboard input
- ✅ Emulated touch at 390×844, 844×390 and 360×640

Please check by hand:

- [ ] Difficulty and fun with real players
- [ ] Sound and music
- [ ] Frame rate on a real laptop and phone
- [ ] Real Android Chrome, iPhone Safari, Firefox
- [ ] The native Share button on a phone

## Known limitations

- Balance was tuned with simulated players, not people.
- Tested only in desktop Chrome with software rendering and emulated touch screens. No real-device testing.
- The daily challenge fixes tasks and events, but mini-game layouts are still random, and it is not tamper-proof (it uses the device clock).
- Bests and achievements are stored on the device only; there is no online leaderboard.
- Coworkers are decoration; only the manager walks around.
- Weekend power-up and payments are not implemented.
