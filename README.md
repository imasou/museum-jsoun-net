# Memory palace

The source of [museum.jsoun.net](https://museum.jsoun.net/): a memory palace you walk through in the browser, built with
Three.js. There are no frameworks, no trackers and no third-party requests.

**Features**

- Rooms and the things to remember in them are listed in one file, `static/data.js`
- First-person walking and jumping, with a card for each item and a set route through them
- A day/night cycle: 10 minutes from noon to midnight and 10 back
- Touch controls on phones, played in landscape
- Graphics that step down by themselves when frames are slow
- Settings for sensitivity, field of view, shadows, light shafts, clouds and grass
- Three.js and fonts are bundled

It needs JavaScript and WebGL.

## Quick start

```sh
python3 build.py --serve       # builds into public/ and serves http://localhost:8001
```

No packages to install. Reload the page to pick up edits in `static/`.

## Project layout

```
static/            the site
  index.html       page and HUD
  palace.js        the world, controls and day/night cycle
  palace.css       HUD styling
  data.js          your rooms and items
  fonts/, vendor/  bundled fonts and Three.js, with their licences
  _headers         response headers for Cloudflare Pages and Netlify
build.py           copies static/ to public/ and serves it
public/            generated output (git-ignored)
```

## Adding to the palace

`static/data.js` lists rooms; the order of the items in a room is the route. Each item has:

| field | meaning |
| --- | --- |
| `title` | the cue |
| `shape` | `book`, `open`, `page` or `stack` |
| `color` | optional, such as `0xff2e88` |
| `image` | the vivid picture |
| `recall` | what it stands for |

## Controls

| key | action |
| --- | --- |
| click | look around (esc releases) |
| `w a s d` or arrows | walk and turn |
| `,` `.` or alt + left/right | strafe |
| page up, page down, end | look up, down, centre |
| space | jump |
| `e`, `x` | open, close |
| `n`, `p` | next, previous |
| `c` | free the cursor |
| `u` | unstuck (again to go further back) |
| hold tab | show the controls |

On a phone: drag on the left to walk, drag anywhere else to look, tap an item or `open` to read it, `jump` to jump.

## Deploying

On Cloudflare Pages:

| setting | value |
| --- | --- |
| Framework preset | None |
| Build command | `python3 build.py` |
| Build output directory | `public` |

Add the subdomain under **Custom domains**.

## Privacy

The site makes no requests to third parties. The only thing stored in the visitor's browser is the settings, in
`localStorage`.

## Licences and credits

- Fonts in `static/fonts/` are [IM Fell English](https://fonts.google.com/specimen/IM+Fell+English)
  and [JetBrains Mono](https://www.jetbrains.com/lp/mono/), both under the SIL Open Font License 1.1.
  Their licence texts sit beside the font files and must stay with them.
- [Three.js](https://threejs.org/) is bundled under the MIT licence (`static/vendor/LICENSE-three.txt`).
