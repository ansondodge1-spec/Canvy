# Steel Arena

A standalone browser game built with React, TypeScript, Vite, and Three.js.

## Run locally

1. Install Node.js (version 20 or newer).
2. Open this repository in a terminal.
3. Run:

```bash
npm install
npm run dev
```

4. Open the local address printed by Vite.

## Production build

```bash
npm run build
npm run preview
```

## Controls

- **WASD / arrow keys** — move
- **Mouse** — look around
- **F** — attack
- **Shift** — dash
- **Space** — jump
- **Q** — switch weapon
- **Upgrade Tree** — spend points earned from defeating robots
- **Robot Garage** — change your robot's colour and frame

The original Softr project is separate; this repository is the standalone code version.

## Current build notes

The app uses Vite 7 with the matching React plugin 5 release. GitHub Actions runs the TypeScript check and production Vite build on pushes to `main`.
