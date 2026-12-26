import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// Relative base: the build works on GitHub Pages, in a subfolder or opened from any host.
export default defineConfig({ base: './', plugins: [react()] })
