# GearMynd

**Learn what each building piece really does. Then build what you imagine, not what the booklet says.**

GearMynd teaches the basics behind beams, pins, gears and air-powered parts to people who know nothing about mechanics, children included. It is in English, with Spanish one click away.

- **Start here**: the basics in 3D, one idea and one short sentence per screen.
- **Pieces**: what each one is for, with a life-size ruler to measure axles.
- **Movement**: what happens when you combine them. Every drawing is in 3D: turn it, zoom in and move the blue parts.
- **Air**: pneumatics from zero, in seven exercises.
- **Builds**: missions with hints instead of step-by-step instructions, plus an idea machine.
- **Your set**: what to look for in some sets, and where to start.

Every topic has something to try on screen, a comparison with daily life, a one-minute exercise with real pieces and what to check when it does not work. *Connections* shows each topic in the middle of the ones it goes with.

It is a static site: no accounts, no database, no tracking. The browser only remembers the language, the theme and the size of your screen for the ruler.

## Run it

You need [Node.js](https://nodejs.org) 20.19+ or 22.12+.

```bash
npm install
```

```bash
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm test` | Tests the maths, the content and every drawing |
| `npm run build` | Builds the site into `dist/` |
| `npm run build:single` | Also builds `dist-single/GearMynd.html`, the whole app in one file |

## Publish on GitHub Pages

1. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions** (one time only).
2. Push to `main`. The workflow tests, builds and publishes the site.

## Add or change content

- Texts: `src/content.ts`. Each one is a pair: `['English', 'Español']`. A concept lists the ones it goes with in `links`.
- First lessons and the pneumatic kit guide: `src/lessons.ts`. Pneumatic parts: `src/airparts.ts`.
- Moving drawings: `src/labs.ts` and `src/air.ts`. Each one is a list of 3D parts from `src/parts.ts`, shown by `src/stage.ts`.
- Maths: `src/mech.ts`.

## Legal

The code is under the [MIT license](LICENSE). The 3D drawings use [three.js](https://threejs.org), also MIT (see `public/THIRD_PARTY_LICENSES.txt`). All drawings and texts are original: please don't add official logos, photos, building instructions or text copied from other sites.

This is an independent project. LEGO® is a trademark of the LEGO Group, which does not sponsor, authorize or endorse it. Other names belong to their owners.
