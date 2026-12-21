import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { visualizer } from 'rollup-plugin-visualizer'

export default defineConfig(({ mode }) => ({
  devtools: false,

  plugins: [
    react(),

    ...(mode === 'analyse'
      ? [
          visualizer({
            filename: 'bundle-analysis.html',
            template: 'treemap',
            gzipSize: true,
            brotliSize: true,
            open: true,
          }),
        ]
      : []),
  ],
}))