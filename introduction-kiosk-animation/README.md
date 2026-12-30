# VShows introduction: kiosk film

The introduction as a film for a big screen. It plays by itself, needs no scrolling or touch, and repeats for as long as it is open. One loop lasts about 2 minutes 18 seconds.

This folder is a complete project. It does not need the other VShows folders. Frontend only: no backend, database, login or API keys.

**AI agents (OpenCode or any other): read [PROJECT.md](PROJECT.md) before changing anything.**

## Run it

You need Node.js 22.12 or newer (`node -v` shows your version). In this folder:

```
npm ci
npm run dev
```

Open the address shown in the terminal, usually http://localhost:5173/.

`npm run build` checks the code and creates the finished site in `dist/`. `npm run preview` opens that finished site.

## Change text

Numbers, modules, steps, Phase 2 items, car labels and team names are in `src/content.ts`. Headings are in `src/intro/Intro.tsx`.

## Add it to the company VShows app

Follow section 6 of [PROJECT.md](PROJECT.md). It has two methods and prompts you can paste into OpenCode.

## Show it on the big screen

1. Prepare it once:

   ```
   npm ci
   npm run build
   ```

2. Start it and leave this terminal open:

   ```
   npm run preview
   ```

3. Close all Chrome windows. Then open the film full screen from a second Command Prompt:

   ```
   start chrome --kiosk http://localhost:4173/
   ```

   Alt+F4 closes it.

- Set Windows sleep and screen-off to "Never". Turn off notifications (Do not disturb).
- Full HD (1920 x 1080) is the safest screen resolution. Landscape and portrait both work.
- The mouse pointer is hidden on the page.
- It always plays the full animation, even if Windows has animation effects switched off.
- Let it run for at least an hour on the real computer before the ceremony.

| Key | Use |
|---|---|
| Right / Left arrow | Next / previous scene |
| Space | Pause and continue |

## Change the speed

In `src/intro/journey.ts`, edit the list `scenes`. `hold` is how many seconds the words stay up. `travel` is how many seconds the camera takes to reach the next scene. Everything else adjusts.

## Problems

| Problem | Fix |
|---|---|
| `npm ci` fails on the Node version | Install Node.js 22.12 or newer |
| `npm ci` cannot download packages | The company network may need its own npm registry or proxy. Ask IT |
| Text shows but there is no car | Check that `/models/car.glb` loads (F12, Network tab) and that hardware acceleration is on |
| Animation is slow | Plug in the laptop, close other programs and use the dedicated graphics card |
| It seems stuck | Press Space once. It may be paused |

## Credits

The car on both pages is adapted from "Car Concept" by Eric Chadwick, (c) 2024 Darmstadt Graphics Group GmbH, from the Khronos glTF Sample Assets, licensed CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Changes: textures and logos removed, materials replaced, geometry compressed. Keep this credit with the project.
