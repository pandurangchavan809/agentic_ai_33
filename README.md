# VShows: introduction and launch pages

Two animated 3D web pages for VShows (Visteon Tech Shows). Frontend only: no backend, database, login or API keys.

| Page | Address | What it does |
|---|---|---|
| Introduction | `/` | Scrolling story: what VShows is, how it works, Phase 2 and the team |
| Launch | `/launch` | The camera enters the car, the CEO presses **Launch**, and the celebration plays |

The pages are separate on purpose. Neither one links to the other.

**AI agents (OpenCode or any other): read [PROJECT.md](PROJECT.md) before changing anything.**

## Run it

You need Node.js 22.12 or newer (`node -v` shows your version).

```
npm ci
npm run dev
```

Open the address shown in the terminal, usually http://localhost:5173/ and http://localhost:5173/launch.

| Command | Use |
|---|---|
| `npm ci` | Install the exact tested package versions |
| `npm run dev` | Run locally while editing |
| `npm run build` | Check types and create the finished site in `dist/` |
| `npm run preview` | Open the finished site from `dist/` locally |

## Change text or names

Show numbers, modules, steps, Phase 2 items, car labels and team names are in `src/content.ts`. The headings are in `src/intro/Intro.tsx`.

## Add it to the company VShows app

Follow section 6 of [PROJECT.md](PROJECT.md). It has two methods and prompts you can paste into OpenCode.

## On launch day

- Use Chrome or Edge with hardware acceleration on.
- Open `/launch` shortly before the CEO arrives. The drive into the car starts as soon as the page loads.
- After the click, the celebration keeps moving and never restarts. Refresh the page to rehearse again.
- Rehearse once on the real computer and big screen.

## Problems

| Problem | Fix |
|---|---|
| `npm ci` fails on the Node version | Install Node.js 22.12 or newer |
| `npm ci` cannot download packages | The company network may need its own npm registry or proxy. Ask IT |
| Text shows but there is no car | Check that `/models/car.glb` loads (F12, Network tab) and that hardware acceleration is on |
| `/launch` gives 404 on a server | The server must return `index.html` for `/launch`. See PROJECT.md, section 6 |
| Animation is slow | Plug in the laptop, close other programs and use the dedicated graphics card |
| Almost no animation | The computer has "reduce motion" switched on. The pages respect that setting |

## Credits

The car on both pages is adapted from "Car Concept" by Eric Chadwick, (c) 2024 Darmstadt Graphics Group GmbH, from the Khronos glTF Sample Assets, licensed CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Changes: textures and logos removed, materials replaced, geometry compressed. Keep this credit with the project.
