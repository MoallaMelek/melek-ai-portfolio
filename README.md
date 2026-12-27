# Melek Moalla's portfolio

**Live site:** https://melek-moalla.vercel.app

The first thing on the page is a hand. GestBot's neural network, 407 parameters, reads it in the browser and decides the colour of the page. Each letter of MELEK follows one finger. With a webcam, the hand is yours, and pointing right or left moves through the projects.

Every project on the home page has something to play with, driven by real data from its repository.

| Project | On the page |
| --- | --- |
| GestBot | The network drawn live as it runs |
| DÉCLIC | Hear a melody, play it back, see your timing |
| Reward Goblin | Replays of trained agents next to the intended solution |
| Agent Crash Lab | Kill the agent at a chosen moment and count the charges |
| Dungeon with Amnesia | Erase the agent's memory halfway |
| Vector | Throw windows with the mouse or a pinch |
| Telekinesis | Eight frames of the real pipeline |
| Hydra | Replay of a real mission |

## Run it

Node.js 22 and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. No environment variables are needed.

```sh
npm run lint
npm run typecheck
npm test
npm run build     # static export in out/
npm run preview   # http://localhost:4173
```

## How it is organised

```text
src/lib/hand/       the classifier, the hand's kinematics, its renderer and the webcam tracker
src/components/hand hero, live network, contact section, webcam dock
src/components/play one component per playable project
src/content/        project facts and case studies
public/data/        recorded runs copied from the project repositories
scripts/            media and data preparation
tests/              includes a check of the classifier against its Python reference
```

- **Classifier.** `src/lib/hand/model.ts` ports GestBot's integer inference. The test compares it, output for output, with the Python reference on 420 samples.
- **Hand.** Ray-marched in WebGL 2 into a small buffer, then printed as a halftone at full resolution. Browsers without WebGL 2 get a flatter version of the same print, drawn on the CPU.
- **Webcam.** MediaPipe loads only after the button is pressed, from jsDelivr and Google Storage. Frames are processed in the browser and never uploaded.
- **Reduced motion.** The hand stays open and still, colours change without the wipe, replays wait for a click.

The site is exported as static files. `vercel.json` sets the build command, cache headers and redirects for removed case studies.
