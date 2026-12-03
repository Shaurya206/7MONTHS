import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

const repository = process.env.GITHUB_REPOSITORY?.split('/').at(-1)
const owner = process.env.GITHUB_REPOSITORY_OWNER
const isAccountSite = repository && owner && repository.toLowerCase() === `${owner.toLowerCase()}.github.io`
const pagesBase = isAccountSite ? '/' : `/${repository || '7MONTHS'}/`

export default defineConfig({
  base: pagesBase,
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/gsap/') || id.includes('/node_modules/@gsap/react/')) return 'gsap'
          if (id.includes('/node_modules/framer-motion/') || id.includes('/node_modules/motion-dom/') || id.includes('/node_modules/motion-utils/')) return 'motion'
          if (id.includes('/node_modules/lucide-react/')) return 'icons'
        },
      },
    },
  },
})
