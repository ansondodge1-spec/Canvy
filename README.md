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

The production site is generated in `dist/`. Vercel is configured to deploy this standalone Vite app from that directory. The browser entry point is `index.html` -> `src/main.tsx` -> `src/App.tsx`.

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

## Build checks

GitHub Actions builds the Vite app, verifies that `dist/index.html` and its JavaScript bundle exist, then runs TypeScript and lint checks on the standalone app.
