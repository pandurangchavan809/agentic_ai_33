# VShows launch page

The camera drives into a 3D car and stops at its centre screen. The CEO presses **Launch**, and a celebration with the VShows logo and "Now live" plays and keeps moving.

This folder is a complete project. It does not need the introduction page. Frontend only: no backend, database, login or API keys.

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

The visible text is in `src/launch/Launch.tsx`. The logo on the launch screen and in the particles is `src/vshows-logo.png`.

## Add it to the company VShows app

Follow section 6 of [PROJECT.md](PROJECT.md). It has two methods and prompts you can paste into OpenCode.

## Sound

All sound is made in code by `src/launch/audio.ts`. There are no audio files and nothing to license. The cues are called from the timelines in `src/launch/Launch.tsx`.

- Browsers keep a page silent until the first click, tap or key. The Launch button always has sound. To hear the drive into the car too, press any key as soon as the page opens, or start Chrome with `--autoplay-policy=no-user-gesture-required`.
- Press **M** to switch the sound off or on.

## On launch day

- Use Chrome or Edge with hardware acceleration on.
- Open the page shortly before the CEO arrives. The drive into the car starts as soon as it loads.
- The celebration never restarts. Refresh the page to rehearse again.
- The button only plays the animation. It does not deploy or switch on anything.
- Rehearse once on the real computer and big screen.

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
