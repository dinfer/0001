import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'
import UnoCSS from 'unocss/vite'

export default defineConfig({
  base: '/0001/',
  plugins: [UnoCSS(), preact()],
})
