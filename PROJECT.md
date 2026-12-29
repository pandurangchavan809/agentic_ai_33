# PROJECT.md: guide for AI agents and developers

Read this whole file before you edit anything. The design is finished and approved. Your job is normally to **add these pages to another app** or **change text**, not to redesign them.

## 1. Rules

1. Do NOT change colours, camera numbers, shaders, timings or layout unless the user asks for exactly that.
2. Do NOT upgrade or replace packages. `three` must stay at exactly `0.182.0`. Newer versions break `postprocessing`.
3. Do NOT turn `stage` (in `src/stage.ts`) into React state, context or a store. It changes 60 times a second.
4. Do NOT add links between the introduction and launch pages.
5. Do NOT add a restart, a second button or a steering wheel to the launch page.
6. Do NOT add company facts, numbers, logos, photos or a car brand name that the user did not give you.
7. Do NOT load anything from the internet at runtime. Fonts, models and lights are all local.
8. Do NOT rename or re-export `car.glb`. The code finds car parts by their names.
9. Make one small change at a time. Run `npm run build` after each one.
10. If something is unclear, stop and ask the user. Do not guess.

## 2. What the project is

- **Introduction (`/`)**: six chapters. Scrolling moves a 3D camera around and inside a car while text appears.
- **Launch (`/launch`)**: used once, live, by one CEO. The car lights up, the camera goes inside to the centre screen, the CEO presses Launch, and "VShows is now live" appears with endless fireworks.

Packages: React 19, TypeScript, Vite 8, Tailwind CSS 4, three.js with React Three Fiber, GSAP (timed animation), Lenis (smooth scroll), wouter (routes). Tailwind 4 has no `tailwind.config.js`; its settings are in `src/index.css` under `@theme`.

## 3. Files

| File | Purpose | Safe to edit? |
|---|---|---|
| `src/content.ts` | Numbers, lists and names | **Yes, start here** |
| `src/intro/Intro.tsx` | Introduction text, layout, scroll logic, scroll hint | Text: yes. Logic: careful |
| `src/intro/journey.ts` | Chapter sizes and camera position per chapter | Only if asked |
| `src/launch/Launch.tsx` | Launch text, button and full launch sequence | Text: yes. Sequence: only if asked |
| `src/index.css` | Colours, text styles, Launch button | Only if asked |
| `src/App.tsx` | Routes, loading bar, fallback without WebGL | Only when integrating |
| `src/main.tsx` | Starts the app | Only when integrating |
| `src/stage.ts` | Shared object between pages and 3D scene | No |
| `src/scene/Scene.tsx` | 3D canvas, quality steps, glow | No |
| `src/scene/Rig.tsx` | Moves the camera; pins labels and button to the car | No |
| `src/scene/Car.tsx` | Car materials, doors, wheels, see-through version | No |
| `src/scene/Cockpit.tsx` | Screens, cabin lights, electronics | No |
| `src/scene/drawScreens.ts` | Draws the screen pictures | No |
| `src/scene/Particles.tsx` | Particles that form the car and the word; fireworks | No |
| `src/scene/Streams.tsx` | Light trails and wheel rings | No |
| `src/scene/World.tsx` | Studio light, sky, road | No |
| `src/scene/shaders.ts` | GPU code | No |
| `public/models/car.glb` | 3D car (3.7 MB) | No |
| `public/models/car-points.bin` | Points for the particles | No |
| `scripts/prepare-car.mjs` | Made the two model files. Not needed again | No |

## 4. How it works

```
scroll (Intro.tsx + journey.ts)  --\
                                    >-- write numbers --> stage --> read every frame --> 3D scene
GSAP timeline (Launch.tsx)       --/
```

- One full-screen `<canvas>` sits behind the page (`.stage`, `position: fixed`). Normal HTML sits on top.
- `stage` holds only numbers. `live` (same file) holds other things: which screen to draw, the HTML labels, and whether 3D has loaded.
- `whenReady(fn)` runs `fn` when the 3D scene is ready. `calm()` is true if the computer asks for reduced motion.

Main `stage` values:

| Value | Meaning |
|---|---|
| `cx cy cz` / `lx ly lz` | Camera position / point it looks at |
| `fov` | Lens angle |
| `sx sy` | Shifts the picture to make room for text |
| `form`, `points` | Particles: waves (0) to car (1); visibility |
| `build`, `cut`, `xray` | How much solid bodywork shows; see-through car |
| `door`, `wheel` | Doors open; steering wheel hidden (1 = hidden) |
| `headlights`, `ambient`, `light` | Headlamps; cabin light; studio light |
| `streams`, `speed`, `boost` | Light trails; road speed; extra speed while scrolling |
| `screens`, `cabin` | Cockpit screens on; launch camera is in the seat |
| `word`, `party` | Particles spell "VShows"; fireworks time (-1 = off) |

### Introduction chapters

| No. | id | Content | Height in screens |
|---|---|---|---|
| 0 | `start` | Title, 4-second scroll hint | 1.9 |
| 1 | `why` | Number of shows per year | 2.3 |
| 2 | `what` | Eight modules, inside the car | 2.6 |
| 3 | `how` | Four steps | 4 |
| 4 | `next` | Phase 2, see-through car with labels (labels only at 1280 px width or more) | 2.3 |
| 5 | `team` | Five groups in order of hierarchy | 1 |

The code uses these numbers directly (for example `chapter === 4`). Adding, removing or reordering chapters means updating every such check and the camera keys in `journey.ts`. Avoid it.

Presenter controls: Left/Right arrows or Page Up/Down change chapter. "Auto play" runs the whole story.

### Launch phases

1. `drive`: lights blink on, camera circles the car, door opens, camera goes in, screens start. "Skip to the button" jumps ahead.
2. `armed`: the Launch button is on the car's centre screen and can be pressed.
3. `party`: starts 0.72 seconds after the click. Cabin blinks, white flash, camera outside, particles form "VShows", fireworks repeat forever.

The click only plays the animation. It does **not** deploy or switch on anything.

## 5. Common changes

| Request | Do this |
|---|---|
| Change a name, number, module, step or label | Edit `src/content.ts` only |
| Change a show count | Edit `shows` in `content.ts`. If the highest number is no longer 101, also change `101` in the bar width in `Intro.tsx` (search `s.count / 101`) |
| Add or remove a module | Keep 8. The car screen has 8 matching icons in `drawScreens.ts` |
| Change a heading | Search for its text in `src/intro/Intro.tsx` |
| Change launch text | Search for its text in `src/launch/Launch.tsx`. The word formed by particles is made in `src/scene/Particles.tsx` |

## 6. Add the pages to the company VShows app

### Step 1: inspect the company app first

Report these to the user before changing anything:

- Framework and build tool (Vite, Next.js, Angular, other) and React version
- Tailwind version, if any
- Router, and whether `/` and `/launch` are already used
- How the app is hosted, and whether it needs login
- Whether a Content Security Policy or proxy limits scripts or files

### Step 2: choose a method

| Situation | Method |
|---|---|
| Not React, React 18 or older, Next.js, Tailwind 3, or unsure | **A** |
| Vite + React 19 (19.0 to 19.3) + Tailwind 4 | **A** is still safest. **B** is possible |

Do not upgrade the company app's React or Tailwind just to use method B.

### Method A: host the built site separately (recommended)

The company app's code stays untouched.

1. In this project run `npm ci`, then `npm run build`.
2. Publish the contents of `dist/` at the **root** of its own address, for example a subdomain chosen by IT.
3. Configure the server to return `index.html` for unknown paths, so `/launch` works. For nginx:

   ```nginx
   location / { try_files $uri $uri/ /index.html; }
   ```

4. Make sure `.glb` and `.bin` files are served and not blocked.
5. If the user wants a link from the company app, use a normal link: `<a href="https://ADDRESS/">`.

**Hosting in a subfolder** such as `/intro/` does not work without code changes, because routes and model paths start at `/`. All of these are needed:

- `vite.config.ts`: add `base: '/intro/'`
- `Car.tsx` (2 places), `Streams.tsx` (2 places), `Particles.tsx` (1 place): change `'/models/...'` to `` `${import.meta.env.BASE_URL}models/...` ``
- `App.tsx`: import `Router` from `wouter` and wrap `<Switch>` in `<Router base="/intro">`
- Server: return `/intro/index.html` for unknown paths under `/intro/`

### Method B: copy into a Vite + React 19 + Tailwind 4 app

1. Create a new git branch in the company app.
2. Copy `src/` from this project to `src/vshows-pages/`, but leave out `main.tsx`.
3. Copy `public/models/` to the company app's `public/models/`.
4. Install the packages:

   ```
   npm install --save-exact three@0.182.0
   npm install @react-three/fiber@^9.8.2 @react-three/drei@^10.7.9 @react-three/postprocessing@^3.2.3 postprocessing@^6.39.6 gsap@^3.15.1 lenis@^1.3.32 wouter@^3.13.0 @fontsource-variable/inter@^6.0.1
   npm install -D @types/three@^0.182.0
   ```

5. Create `src/vshows-pages/index.tsx`:

   ```tsx
   import App from './App'
   import './index.css'

   export default App
   ```

6. Load it lazily in the company router, so other pages do not download the 3D code. Example for React Router:

   ```tsx
   const VShowsPages = lazy(() => import('./vshows-pages'))
   // inside <Routes>, outside the normal header/sidebar layout:
   <Route path="/introduction" element={<Suspense fallback={null}><VShowsPages /></Suspense>} />
   <Route path="/launch" element={<Suspense fallback={null}><VShowsPages /></Suspense>} />
   ```

7. In the copied `App.tsx`, make its paths match exactly. For the example above:

   ```tsx
   <Switch>
     <Route path="/introduction" component={Intro} />
     <Route path="/launch" component={Launch} />
   </Switch>
   ```

   Remove the `<Redirect to="/" />` route and its import. Otherwise it can redirect the company app's own pages.
8. Open these pages with a normal `<a href="/introduction">`, not the router's `<Link>`, and leave them the same way. `index.css` changes the whole document (dark background, hidden scrollbar, theme colours). A full page load removes those styles again.
9. Remove the second `@import 'tailwindcss'` only if the build reports a conflict, and then test both the company pages and these pages.
10. Check that no parent element has CSS `transform`, `filter` or `overflow: hidden`. These break the fixed canvas and pinned text.

If method B fails after two attempts, stop, go back to the previous commit and use method A.

### Prompts to paste into OpenCode

Use one at a time and check the result before the next.

**1. Inspect only**

> Read PROJECT.md in the VShows pages project completely. Then inspect our company app and answer every question in section 6, step 1. Do not change any file. Tell me whether to use method A or B, and why.

**2. Integrate**

> Follow section 6 of PROJECT.md, method [A or B], step by step. Work on a new git branch. Obey all rules in section 1. Do not redesign anything and do not upgrade existing packages. After each step, tell me what you changed. Stop and ask me if a step does not fit our app.

**3. Check**

> Run the build and go through the checklist in section 7 of PROJECT.md. List each item as pass, fail or not tested. Do not say an item passed if you did not test it.

## 7. Checklist

- [ ] `npm run build` finishes without errors
- [ ] Introduction: light forms the car, then the solid car appears
- [ ] The scroll hint disappears after about 4 seconds, or on scroll
- [ ] All six chapters appear while scrolling
- [ ] Phase 2: see-through car, with five labels on a wide screen
- [ ] Launch: camera enters the car, no steering wheel, one Launch button on the screen
- [ ] After the click: fireworks and "VShows is now live", still moving after one minute, no restart
- [ ] Opening `/launch` directly and refreshing it both work
- [ ] No red errors in the browser console (F12) and no failed files in the Network tab
- [ ] The company app's other pages look the same as before

## 8. Common errors

| Error | Cause and fix |
|---|---|
| Car missing, `car.glb` 404 | `public/models/` was not copied, or the site is in a subfolder (section 6, method A) |
| `Unexpected token '<'` while loading the car | The server returned `index.html` instead of the model. Fix the path |
| `Car part missing: ...` | `car.glb` was changed. Restore the original |
| `Invalid hook call` or two React copies | Run `npm ls react`. Only one version may be installed |
| Peer dependency error for `three` | Set `three` to exactly `0.182.0`. Do not use `--force` |
| Page is unstyled | `index.css` is not imported, or the app does not run Tailwind 4 |
| Launch button missing | The 3D scene did not load. Read the first console error |

## 9. Licence

The car model needs a credit under CC BY 4.0. The text is in [README.md](README.md) under "Credits". Keep it when you copy the project.
