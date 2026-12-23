import { defineConfig } from 'vite'
import viteReact from '@vitejs/plugin-react'

// This repository is the standalone Vite game. The browser entry point is
// index.html -> src/main.tsx; do not run it through TanStack Start or Nitro.
export default defineConfig({
  plugins: [viteReact()],
})
