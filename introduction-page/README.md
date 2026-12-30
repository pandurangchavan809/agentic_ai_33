# VShows introduction page

A scrolling 3D story in six chapters: what VShows is, why it exists, how it works, Phase 2 and the team.

This folder is a complete project. It does not need the launch page. Frontend only: no backend, database, login or API keys.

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

## Presenting

- Scroll, or use Left/Right arrows or Page Up/Down to change chapter.
- **Auto play** at the bottom runs the whole story.
- Use Chrome or Edge with hardware acceleration on, and test on the real screen first.

## Problems

| Problem | Fix |
|---|---|
| `npm ci` fails on the Node version | Install Node.js 22.12 or newer |
| `npm ci` cannot download packages | The company network may need its own npm registry or proxy. Ask IT |
| Text shows but there is no car | Check that `/models/car.glb` loads (F12, Network tab) and that hardware acceleration is on |
| Animation is slow | Plug in the laptop, close other programs and use the dedicated graphics card |
| Almost no animation | The computer has "reduce motion" switched on. The page respects that setting |

## Credits

The car on both pages is adapted from "Car Concept" by Eric Chadwick, (c) 2024 Darmstadt Graphics Group GmbH, from the Khronos glTF Sample Assets, licensed CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Changes: textures and logos removed, materials replaced, geometry compressed. Keep this credit with the project.
