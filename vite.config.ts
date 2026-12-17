import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { cpSync } from 'node:fs'

// PDF.js needs these decoders for scanned JPEG2000 books and embedded fonts.
for (const folder of ['wasm', 'cmaps', 'standard_fonts']) {
  cpSync(new URL(`./node_modules/pdfjs-dist/${folder}`, import.meta.url), new URL(`./public/pdf-assets/${folder}`, import.meta.url), { recursive: true })
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
})
