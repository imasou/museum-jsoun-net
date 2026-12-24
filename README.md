# Memory palace

The source of [museum.jsoun.net](https://museum.jsoun.net/): a memory palace you walk through in the browser, built with
Three.js. There are no frameworks, no trackers and no third-party requests.

**Features**

- One building per module and one floor per week, with stairs between the floors; the palace shipped with the site is in `static/content.js` (maths, fluid mechanics and strength of materials)
- Each item stands on its table as a cue object (a mug, a ladder, a bell curve, …) and its card shows maths typeset with KaTeX
- First-person walking and jumping, with a card for each item and a set route through them
- A day/night cycle: 10 minutes from noon to midnight and 10 back
- Touch controls on phones, played in landscape
- Graphics that step down by themselves when frames are slow
- Settings for sensitivity, field of view, shadows, light shafts, clouds and grass
- Three.js and fonts are bundled
- **Multiplayer** — shared palace via WebSocket (Durable Object), 32 players, 50 Hz sync
- **End-to-end encrypted chat** — ECDH + AES-GCM, server relays ciphertext only
- **Player avatars** — matte white capsules with pitch-tracking eyes, squint on zoom
- **Client-side prediction & server reconciliation** — 50 Hz, authoritative collision
- **Time sync** — shared clock, `/time` command with edit key
- **Zoom/binoculars** — hold `c` for 2×, render scale adapts, eyes squint

It needs JavaScript and WebGL.

## Quick start

```sh
python3 build.py --serve       # builds into public/ and serves http://localhost:8001
```

No packages to install. Reload the page to pick up edits in `static/`.

## How it is organised

```
static/
  index.html      page and HUD
  palace.css      HUD styling
  content.js      the palace shipped with the site (modules, weeks, items)
  modules.js      the palace's shape, shared with the server
  data.js         loads the saved palace (or the sample)
  js/main.js      loads everything, runs the frame loop
  js/core/        constants, shared state, renderer
  js/world/       light, sky, clouds, halls, items and their cue objects (things.js, things-more.js), grounds, day and night
  js/grass/       mask, blades, shader, trail, motes
  js/player/      physics, keyboard, mouse, touch
  js/loop/        the per-frame steps: input, movement, camera, scenery, hints
  js/ui/          card, compass, settings
  js/view/        wide-angle pass, graphics scaling
  fonts/, vendor/ bundled fonts, Three.js and KaTeX, with their licences
  _headers        response headers for the host
build.py          copies static/ to public/ and serves it
public/           generated output (git-ignored)
```

## Maintaining

- Modules, weeks and items are edited in the palace (`i`, `r`), in `/edit.html`, or in `static/content.js` for the sample; no code changes are needed.
- Each file in `static/js/` has one job and imports what it uses. Avoid import cycles between code that runs on load.
- A value that one file changes and another reads goes in `static/js/core/state.js`.
- `static/vendor/` is third-party code: replace it whole, never edit it.

Before committing, install the tools once with `pip install -r requirements-dev.txt` (Node is needed for `npx`), then run:

```sh
black .
ruff check .
npx --yes eslint@9.17.0 .
npx --yes prettier@3.3.3 --write "static/**/*.{js,css,html}"
npx --yes -p typescript@5.7.2 tsc -p .
```

Python follows PEP 8 as formatted by `black`; JavaScript and CSS are formatted by Prettier. Keep functions under 60 lines and leave no linter warnings. CI runs the same checks on every push.

### Type checking

The code stays plain JavaScript with no build step. Every file in `server/` and `static/` starts with `// @ts-check` and is checked by `tsc` in `strict` mode using JSDoc types (`static/vendor/` is third-party and left out). The message shapes both sides must agree on live in `types/protocol.d.ts` (types only, never shipped), so renaming or dropping a field on one side fails the check on the other. `types/events.d.ts` types the `palace:*` events and `types/workers.d.ts` adds the two Cloudflare Workers APIs. New files should start with `// @ts-check` too.

Three.js is typed with `@types/three` 0.170.0, pinned in `package.json` to match the vendored r170. It is only for the checker: the site still loads `static/vendor/`, and `npm ci` is needed only to run `tsc`. The page maps `three` to the WebGL build, or with `?webgpu` to the WebGPU build, so `types/three.d.ts` checks every `three` import against both. That means a node (TSL) name used outside `js/gpu/` would not be caught; keep those in `js/gpu/`, which only loads with `?webgpu`. `types/nodes.d.ts` adds `TSLNode` (any node value) and `TSLValue` (a node or a plain number) for the node code. Where @types/three 0.170 lags Three r170 there is one cast, with a comment: `nodeFn`/`layoutFn` in `js/gpu/math.js` (`Fn` with arguments, and `setLayout`), `shadowNode` in `js/gpu/sunshade.js`, `colorNode` in `js/gpu/skyfill.js`, and `gpuRenderer` in `core/renderer.js` (the renderer seen as the `WebGPURenderer` it is with `?webgpu`). When upgrading Three, bump `@types/three` to the same version and let `tsc` list what changed.

```sh
npm ci                                   # once
npx -p typescript@5.7.2 tsc -p .         # the same check CI runs
```

## Adding to the palace

A palace is a list of **modules**, each with a list of **weeks**, each with a list of **items** (`static/modules.js` has the types, `static/content.js` the sample). Each module is a building on the hillside (`static/js/world/sites.js` places them), and each week is one floor of it, week 1 on the ground floor. The stairs stand back to back along the east wall: each flight comes up through a railed hole in the floor above, and the next starts behind you. A board over the door names the module, and one on each floor's north wall names the week, in the module's colour (the slider on the edit page). The palace has one storybook theme: timber framed towers (`static/js/world/castle.js`) with varied windows (`windows.js`), and lamplit rooms that take turns as a library, a sitting room and a potion kitchen (`decor.js`, `furniture.js`), with cloth in the module's colour. Cobbled paths, lamp posts and a garden (`grounds.js` is the plan, `garden.js` builds it) lie between them. The world looks natural and the objects of the notes look like toys. Stone, wood, plaster and earth have a faint unevenness from one small block of noise (`grain.js`), stones and roof tiles are modelled (`masonry.js`, `roof.js`), and trees carry sprays of leaves (`foliage.js`), while the objects are plain. Lamps, doorways, the well and the furniture are trimmed with scrolls, columns and carved leaves (`ornament.js`). Fire, smoke and sparks are pictures that turn to face you (`fire.js`, with its WebGPU twin in `static/js/gpu/fire.js`). It all stands on an island with hills, cliffs and one cove with a beach. Its shape (`island.js`) is shared by the ground (`terrain.js`), the grass, the player and the sea; you can walk up slopes but not cliffs. Lamplight is worked out once for each corner of every mesh (`lamps.js`), so it costs little to draw. Items stand on tables round each floor, clockwise from the door, with gaps for the door and the stairs; the order of the items on a floor is the route. Only the floors next to you have their items drawn. Limits: 8 modules, 14 weeks a module, 30 items a week.

A palace saved before modules (a list of rooms) still loads: each old room becomes a module with one week. It is saved in the new shape (storage key `modules`) the next time something is edited, and the old `rooms` entry is left as it was.

Each item has:

| field    | meaning                                                                                                                     |
| -------- | --------------------------------------------------------------------------------------------------------------------------- |
| `title`  | the cue                                                                                                                     |
| `shape`  | what stands on the table: `book`, `open`, `page`, `stack`, or a cue object (`SHAPES` in `static/modules.js` lists them all) |
| `color`  | optional, such as `0xff2e88`                                                                                                |
| `image`  | optional: a picture to go with it, shown on the card                                                                        |
| `recall` | what it stands for; maths in LaTeX between `$…$`, or `$$…$$` on a line of its own                                           |

The `title` can hold LaTeX too. A new cue object is a builder in `static/js/world/things.js` plus its name in `SHAPES`; the server only keeps shapes from that list. Cards are typeset with KaTeX (`static/vendor/katex/`, loaded from the site like Three.js) with `trust: false`, so card text can't add links or HTML.

## Controls

| key                     | action                                                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| click                   | look around (esc releases the cursor; esc again closes any open panel)                                                               |
| `w a s d` or arrows     | walk and turn                                                                                                                        |
| `,` `.`                 | strafe                                                                                                                               |
| page up, page down, end | look up, down, centre                                                                                                                |
| space                   | jump                                                                                                                                 |
| left click              | open the item you face                                                                                                               |
| right click             | hit a player you are looking at (Minecraft 1.7 knockback; 3.2 m reach to a rounded body, half a second before they can be hit again) |
| `x`                     | close                                                                                                                                |
| `n`, `p`                | next, previous                                                                                                                       |
| left alt                | free the cursor (hold)                                                                                                               |
| `u`                     | unstuck (again to go further back)                                                                                                   |
| `c` (hold)              | zoom (binoculars)                                                                                                                    |
| `t` / `/`               | chat & commands                                                                                                                      |
| f3                      | show or hide the controls                                                                                                            |
| tab (hold)              | list the players                                                                                                                     |

On a phone: drag on the left to walk, drag anywhere else to look, tap an item or `open` to read it, `jump` to jump.

## WebGPU (experimental)

The palace draws with WebGL by default. Add `?webgpu` to the address to try Three's `WebGPURenderer` instead. Every shader has a node (TSL) twin in `static/js/gpu/`: sky, clouds, stars, sun and moon, sea, grass and its trail, pollen, light shafts, cloud shadows and the wide-angle pass. Where the browser has no WebGPU the same node shaders run on its WebGL 2 backend. The `renderer` command says which renderer is drawing.

To do:

- [ ] shadows: let the sun's shadow map change size with the quality settings (a resized map leaves the lit materials reading a deleted texture, so it keeps its first size)
- [ ] pollen: draw as points again if WebGPU gains point sizes (it draws points one pixel wide, so they are small quads for now)
- [ ] sea: check the noise is smooth on real GPUs (the hash no longer uses sin(), which made squares)
- [ ] test on more GPUs and compare with the WebGL version

## Trying multiplayer locally

```sh
cp .dev.vars.example .dev.vars        # EDIT_KEY is whatever you put here
python3 build.py && npx wrangler dev  # http://localhost:8787
```

Open `http://localhost:8787/?name=ann` and `http://localhost:8787/?name=bob` in two windows (`python3 build.py --serve` has no server, so it shows `offline`). On the deployed site the edit key is the value you gave `npx wrangler secret put EDIT_KEY`.

**Chat:** press `t` or `/` to open command line; type message and Enter to send (E2E encrypted).

**Zoom:** hold `c` for binoculars (2×); peer eyes squint while zoomed.

## Commands

Press `/` (or `t`) and type a command; `help` lists them. Useful ones:

| command                               | description                                         |
| ------------------------------------- | --------------------------------------------------- |
| `key <password>`                      | save edit key for this browser                      |
| `name <username>`                     | set your display name                               |
| `who`                                 | list online players                                 |
| `tp <floor or item>`                  | teleport to a floor (module · week) or item         |
| `home`                                | return to start position                            |
| `time`                                | show current day/night cycle                        |
| `time <sec>` or `time <hh:mm>`        | set shared time (requires edit key)                 |
| `renderer`                            | show WebGL/WebGPU backend                           |
| `add <title> \| <shape> \| <#colour>` | add item to the floor you are on                    |
| `newmodule <name>`                    | add a module (a new building)                       |
| `newweek [name]`                      | add a week (a new top floor) to this module         |
| `renamemodule <name>`                 | rename this module                                  |
| `renameweek <name>`                   | rename this week                                    |
| `delweek`                             | remove this week (the last week removes the module) |
| `clear`                               | clear command log                                   |

## Multiplayer and editing

Everyone joins one palace with a username. Press `i` (or `edit`) facing an item to change it, or in a hall to add one; the object floats beside the form and changes as you type. Press `g` facing an item to pick it up, walk anywhere in the palace, and click another item to swap the two, or an empty spot to put it last on that floor. Press `r` (or `rooms`) to add, rename or remove modules and weeks. Saving needs the edit key.

Other players are drawn 100 ms in the past, blended between their updates (`static/js/net/smoothing.js`), so they move evenly however the network bunches the updates. Each update carries the sender's clock for this. Because of that delay, the server checks a swing against where the target was over the last moment (your ping plus 200 ms, at most 600 ms), and uses the direction you were looking when you swung (`hitAlong` in `server/worker.js`).

For bigger changes, open `/edit.html`: the whole palace as an outline (drag items between weeks, reorder and rename weeks and modules, undo) or as text, saved in one go. `static/content.js` is only the starting content.

```sh
python3 build.py && npx wrangler dev   # run locally, with EDIT_KEY=... in .dev.vars
npx wrangler secret put EDIT_KEY       # once
python3 build.py && npx wrangler deploy
```

## Deploying to Cloudflare

This site is **one Cloudflare Worker**: the files in `public/` are served as static assets, and a small script (`server/worker.js`) plus a Durable Object (`Palace`) provide multiplayer, chat relay and saved edits. A plain **Pages** project cannot host a Durable Object, so use the Worker route. Pages is explained at the end for a static-only copy.

### What you need

- A free Cloudflare account (https://dash.cloudflare.com/sign-up). Durable Objects with SQLite storage are available on the free plan.
- Node.js (for `npx wrangler`) and Python 3.12.
- A domain on Cloudflare if you want `museum.example.com`; without one you get a free `museum-jsoun-net.<your-subdomain>.workers.dev` address.

### A. Deploy from your computer (quickest)

1. Log in once: `npx wrangler login` (a browser window opens; allow access).
2. Build the site into `public/`: `python3 build.py`.
3. Set the edit key, the password for editing the palace and setting the time (you are asked to type it; it is stored encrypted at Cloudflare and never put in the repo): `npx wrangler secret put EDIT_KEY`.
   If Wrangler says the Worker does not exist yet, run step 4 first, then this, then step 4 again.
4. Publish: `npx wrangler deploy`. It prints the address, for example `https://museum-jsoun-net.<you>.workers.dev`. The first deploy also creates the Durable Object (the `[[migrations]]` block in `wrangler.toml`).
5. Open the address, pick a username, and try `/key <your key>` then `t` to chat.

To publish again after any change, run `python3 build.py && npx wrangler deploy`. The saved palace content is kept between deploys.

### B. Deploy from GitHub (automatic on every push)

1. Push this folder to a GitHub repository.
2. In the Cloudflare dashboard open **Workers & Pages → Create → Import a repository** (the Worker flow, not Pages), and choose the repository.
3. Set **Build command** to `python3 build.py` and **Deploy command** to `npx wrangler deploy`. Leave the root directory as `/`.
4. Under **Settings → Variables and Secrets** add a **Secret** named `EDIT_KEY` with your password.
5. Save and deploy. Every push to the main branch rebuilds and publishes.

### Your own domain

In the dashboard open the Worker, then **Settings → Domains & Routes → Add → Custom domain**, and enter `museum.example.com` (the domain must be on Cloudflare; the DNS record is created for you). WebSockets work on custom domains with no extra setup.

### Checking and fixing

- `npx wrangler tail` shows live logs from the deployed Worker.
- If the page loads but there is no multiplayer (`offline` in the corner), you probably deployed the static files only; deploy with `npx wrangler deploy`, not as a Pages project.
- Local development uses `.dev.vars` (copy `.dev.vars.example`; it is git-ignored) and `npx wrangler dev`.

### Static-only copy on Pages (no multiplayer, no editing)

Create a **Pages** project, choose **Connect to Git**, set the build command to `python3 build.py` and the output directory to `public`. The palace then shows the sample content and everything that needs the server stays off.

## Privacy

The site makes no requests to third parties. The browser stores the settings, username and edit key. The server keeps the palace content and relays names, positions, and encrypted chat (ciphertext only) without saving them. Chat is end-to-end encrypted (ECDH P-256 + AES-256-GCM); the server cannot read messages.

## Licences and credits

- Fonts in `static/fonts/` are [IM Fell English](https://fonts.google.com/specimen/IM+Fell+English)
  and [JetBrains Mono](https://www.jetbrains.com/lp/mono/), both under the SIL Open Font License 1.1.
  Their licence texts sit beside the font files and must stay with them.
- [Three.js](https://threejs.org/) is bundled under the MIT licence (`static/vendor/LICENSE-three.txt`).
- [KaTeX](https://katex.org/) 0.19.1 is bundled under the MIT licence (`static/vendor/katex/LICENSE.txt`), with only its woff2 fonts.

`/fingerprint <name>` shows a code to compare out loud with that player, to check their chat key was not swapped.
