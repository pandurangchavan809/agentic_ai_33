# PROJECT.md: guide for AI agents and developers (VShows introduction page)

Read this whole file before you edit anything. The design is finished and approved. Your job is normally to **add this page to another app** or **change text**, not to redesign it.

## 1. Rules

1. Do NOT change colours, camera numbers, shaders, timings or layout unless the user asks for exactly that.
2. Do NOT upgrade or replace packages. `three` must stay at exactly `0.182.0`. Newer versions break `postprocessing`.
3. Do NOT turn `stage` (in `src/stage.ts`) into React state, context or a store. It changes 60 times a second.
4. Do NOT add links to the launch page. The two pages are separate on purpose.
5. Do NOT add, remove or reorder chapters unless the user asks for exactly that.
6. Do NOT add company facts, numbers, logos, photos or a car brand name that the user did not give you.
7. Do NOT load anything from the internet at runtime. Fonts, models and lights are all local.
8. Do NOT rename or re-export `car.glb`. The code finds car parts by their names.
9. Make one small change at a time. Run `npm run build` after each one.
10. If something is unclear, stop and ask the user. Do not guess.

## 2. What the project is

A scrolling 3D story in six chapters: what VShows is, why it exists, how it works, Phase 2 and the team.

It is one page with no router, so it opens at any address. The launch page is a separate project owned by another teammate.

Packages: React 19, TypeScript, Vite 8, Tailwind CSS 4, three.js with React Three Fiber, GSAP (timed animation), Lenis (smooth scroll). Tailwind 4 has no `tailwind.config.js`; its settings are in `src/index.css` under `@theme`.

## 3. Files

| File | Purpose | Safe to edit? |
|---|---|---|
| `src/content.ts` | Numbers, lists and names | **Yes, start here** |
| `src/intro/Intro.tsx` | Introduction text, layout, scroll logic, scroll hint | Text: yes. Logic: careful |
| `src/intro/journey.ts` | Chapter sizes and camera position per chapter | Only if asked |
| `src/index.css` | Colours, text styles, Launch button | Only if asked |
| `src/App.tsx` | Page, loading bar, fallback without WebGL | Only when integrating |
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

`src/scene/` and `src/stage.ts` are the same in both VShows pages, so they contain some parts that only the launch page uses. Leave those parts in.

## 4. How it works

```
scroll (Intro.tsx + journey.ts) -- writes numbers --> stage -- read every frame --> 3D scene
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

## 5. Common changes

| Request | Do this |
|---|---|
| Change a name, number, module, step or label | Edit `src/content.ts` only |
| Change a show count | Edit `shows` in `content.ts`. If the highest number is no longer 101, also change `101` in the bar width in `Intro.tsx` (search `s.count / 101`) |
| Add or remove a module | Keep 8. The car screen has 8 matching icons in `drawScreens.ts` |
| Change a heading | Search for its text in `src/intro/Intro.tsx` |

## 6. Add the page to the company VShows app

### Step 1: inspect the company app first

Report these to the user before changing anything:

- Framework and build tool (Vite, Next.js, Angular, other) and React version
- Tailwind version, if any
- Router, and whether `/introduction` is already used
- How the app is hosted, and whether it needs login
- Whether a Content Security Policy or proxy limits scripts or files

### Step 2: choose a method

| Situation | Method |
|---|---|
| Not React, React 18 or older, Next.js, Tailwind 3, or unsure | **A** |
| Vite + React 19 (19.0 to 19.3) + Tailwind 4 | **A** is still safest. **B** is possible |

Do not upgrade the company app's React or Tailwind just to use method B.

### Method A: host the built page separately (recommended)

The company app's code stays untouched.

1. In this folder run `npm ci`, then `npm run build`.
2. Publish the contents of `dist/` at the **root** of its own address, for example a subdomain chosen by IT.
3. Make sure `.glb` and `.bin` files are served and not blocked.
4. If the user wants a link from the company app, use a normal link: `<a href="https://ADDRESS/">`.

**Hosting in a subfolder** such as `/introduction/` needs these changes, because model paths start at `/`:

- `vite.config.ts`: add `base: '/introduction/'`
- `Car.tsx` (2 places), `Streams.tsx` (2 places), `Particles.tsx` (1 place): change `'/models/...'` to `` `${import.meta.env.BASE_URL}models/...` ``

### Method B: copy into a Vite + React 19 + Tailwind 4 app

1. Create a new git branch in the company app.
2. Copy `src/` from this folder to `src/vshows-introduction/`, but leave out `main.tsx`.
3. Copy `public/models/` to the company app's `public/models/`. The launch page uses the same two files, so if they are already there, keep them.
4. Install the packages:

   ```
   npm install --save-exact three@0.182.0
   npm install @react-three/fiber@^9.8.2 @react-three/drei@^10.7.9 @react-three/postprocessing@^3.2.3 postprocessing@^6.39.6 gsap@^3.15.1 lenis@^1.3.32 @fontsource-variable/inter@^6.0.1
   npm install -D @types/three@^0.182.0
   ```

5. Create `src/vshows-introduction/index.tsx`:

   ```tsx
   import App from './App'
   import './index.css'

   export default App
   ```

6. Load it lazily in the company router, so other pages do not download the 3D code. Example for React Router:

   ```tsx
   const VShowsIntroduction = lazy(() => import('./vshows-introduction'))
   // inside <Routes>, outside the normal header/sidebar layout:
   <Route path="/introduction" element={<Suspense fallback={null}><VShowsIntroduction /></Suspense>} />
   ```

7. Open the page with a normal `<a href="/introduction">`, not the router's `<Link>`, and leave it the same way. `index.css` changes the whole document (dark background, hidden scrollbar, theme colours). A full page load removes those styles again.
8. Check that no parent element has CSS `transform`, `filter` or `overflow: hidden`. These break the fixed canvas and pinned text.
9. If the launch page is added to the same app, keep it in its own folder with its own copy of `scene/` and `stage.ts`. Do not merge the two folders.

If method B fails after two attempts, stop, go back to the previous commit and use method A.

### Prompts to paste into OpenCode

Use one at a time and check the result before the next.

**1. Inspect only**

> Read PROJECT.md in the VShows introduction page project completely. Then inspect our company app and answer every question in section 6, step 1. Do not change any file. Tell me whether to use method A or B, and why.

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
- [ ] Opening the page directly and refreshing it both work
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

## 9. Licence

The car model needs a credit under CC BY 4.0. The text is in [README.md](README.md) under "Credits". Keep it when you copy the project.
