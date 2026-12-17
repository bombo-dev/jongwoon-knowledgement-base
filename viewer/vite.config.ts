import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { kbContent } from './content-plugin.ts'

// GitHub Pages 주소: https://bombo-dev.github.io/jongwoon-knowledgement-base/
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/jongwoon-knowledgement-base/' : '/',
  plugins: [react(), kbContent('..')],
}))
