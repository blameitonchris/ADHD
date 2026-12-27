import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'

function shoppingOrigins(mode: string) {
  if (mode === 'iphone') return ''
  const env = loadEnv(mode, process.cwd(), 'VITE_SHOPPING_')
  if (!env.VITE_SHOPPING_CLIENT) return ''
  const origins = [env.VITE_SHOPPING_AUTH, env.VITE_SHOPPING_API].map((s) => {
    if (!/^https:\/\/[\w.-]+(\/[\w/-]*)?$/.test(s)) throw Error('Check HTTPS shopping endpoints.')
    return new URL(s).origin
  })
  return ' ' + origins.join(' ')
}
export default defineConfig(({ mode }) => ({
  build: {
    outDir: mode === 'iphone' ? 'dist-iphone' : 'dist',
    target: mode === 'iphone' ? 'safari16' : undefined,
  },
  base: './',
  plugins: [
    react(),
    {
      name: 'direction-offline',
      apply: 'build',
      transformIndexHtml() {
        return [
          {
            tag: 'meta',
            injectTo: 'head-prepend' as const,
            attrs: {
              'http-equiv': 'Content-Security-Policy',
              content:
                "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self'" +
                shoppingOrigins(mode) +
                "; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'",
            },
          },
        ]
      },
      closeBundle() {
        if (mode === 'iphone') return
        const dir = 'dist'
        const files = readdirSync(dir, { recursive: true, withFileTypes: true })
          .filter((f) => f.isFile() && f.name !== 'sw.js')
          .map((f) =>
            join(f.parentPath, f.name)
              .slice(dir.length + 1)
              .replaceAll('\\', '/'),
          )
          .sort()
        const source = readFileSync('src/worker.js', 'utf8')
        const hash = createHash('sha256').update(source)
        for (const f of files) hash.update(f).update(readFileSync(join(dir, f)))
        writeFileSync(
          join(dir, 'sw.js'),
          'const files=' +
            JSON.stringify(files) +
            ', version="' +
            hash.digest('hex').slice(0, 16) +
            '";\n' +
            source,
        )
      },
    },
  ],
}))
