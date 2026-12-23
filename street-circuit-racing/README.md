# Street Circuit Racing

A browser-based 3D arcade racer built with TypeScript, Three.js, Rapier and Vite. Cars, circuits, scenery and audio are generated locally. No external art assets or accounts are required.

## Run locally

Install Node.js 20.19+ or 22.12+ and then run these commands in the project directory.

```bash
npm install
npm run dev
```

Open the URL printed by Vite, usually http://localhost:5173. A WebGL-capable browser is required. Audio starts after your first interaction.

## Controls

| Input | Action |
| --- | --- |
| W / Up | Accelerate |
| S / Down | Brake, then reverse |
| A / Left, D / Right | Steer |
| Space | Handbrake |
| Shift | Nitro |
| C | Cycle cameras |
| Escape | Pause or resume |

Gamepads support the left stick, triggers, A for handbrake and B for nitro. Touch devices show on-screen driving controls.

## Racing and garage

- Race on four closed circuits with three to seven AI opponents, three difficulty levels and selectable lap counts.
- Complete checkpoints in order to register laps. Finish higher, set a personal best, complete the top-three objective or earn 250 drift points for additional Credits.
- Start with the Vela S1 and 3,000 Credits. Buy five more cars, install up to three levels in each upgrade category and switch between street and drift tires.
- Customize paint, wheels, stripes and headlights. Changes to performance apply in races.
- Adjust graphics quality, audio volumes, camera, distance and speed units in Settings.
- Progress is stored in browser local storage for the current browser and origin. Reset Progress clears the profile after confirmation. Clearing browser data also removes progress.

## Build and verify

```bash
npm test
npm run build
npm run preview
```

The production site is written to `dist/`. Serve that directory with a static web server. The preview command serves the production build locally.

The automated tests cover economy, persistence and AI completion on all four circuits. An optional browser smoke test checks the garage, refresh, track selection, driving and pause. Start the dev server first, then run

```bash
node scripts/smoke.mjs
```

The smoke test defaults to Chrome on Windows. Set `CHROME_PATH` to a Chromium executable on other systems and optionally set `GAME_URL` to the server URL.

## Project layout

| File | Responsibility |
| --- | --- |
| `src/data.ts` | Car, track and upgrade definitions |
| `src/models.ts`, `src/showroom.ts` | Procedural cars, showroom and lighting |
| `src/track.ts` | Road geometry, boundaries and scenery |
| `src/physics.ts` | Arcade driving, Rapier bodies and AI steering |
| `src/race.ts` | Race simulation, cameras and effects |
| `src/audio.ts` | Synthesized engine and effects audio |
| `src/save.ts` | Credits, purchases and local persistence |
| `src/ui.ts`, `src/style.css` | Menus, garage, HUD and results |
| `src/main.ts` | Application lifecycle and input |

The driving model uses planar velocity, lateral grip and a height sampled from the road. Rapier resolves car collisions. This keeps the simulation responsive while the road and vehicle meshes provide the visual elevation and body movement.
