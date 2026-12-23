import { defineConfig } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { softr } from '@softr/sdk/vite'

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    tailwindcss(),
    tanstackStart({
      importProtection: {
        client: {
          specifiers: ['@softr/sdk/server'],
        },
      },
      router: {
        customScaffolding: {
          routeTemplate: '',
        },
      },
    }),
    softr(),
    viteReact(),
  ],
})
