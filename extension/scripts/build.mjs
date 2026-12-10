import { build as viteBuild } from 'vite'
import * as esbuild from 'esbuild'
import { cpSync, mkdirSync, rmSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const rootDir = resolve(__dirname, '..')
const distDir = resolve(rootDir, 'dist')
const isWatch = process.argv.includes('--watch')

async function buildExtension() {
  rmSync(distDir, { recursive: true, force: true })
  mkdirSync(resolve(distDir, 'content'), { recursive: true })

  // 1. Copy manifest.json
  cpSync(resolve(rootDir, 'manifest.json'), resolve(distDir, 'manifest.json'))

  // 2. Build Side Panel React app with Vite
  await viteBuild({
    configFile: resolve(rootDir, 'vite.config.ts'),
  })

  // 3. Build background service worker (ESM) and content scripts (IIFE) with esbuild
  const commonEsbuild = {
    bundle: true,
    sourcemap: true,
    target: 'es2022',
    logLevel: 'info',
  }

  if (isWatch) {
    const ctxBg = await esbuild.context({
      ...commonEsbuild,
      entryPoints: [resolve(rootDir, 'src/background/index.ts')],
      outfile: resolve(distDir, 'background.js'),
      format: 'esm',
    })
    const ctxBridge = await esbuild.context({
      ...commonEsbuild,
      entryPoints: [resolve(rootDir, 'src/content/bridge.ts')],
      outfile: resolve(distDir, 'content/bridge.js'),
      format: 'iife',
    })
    const ctxRunner = await esbuild.context({
      ...commonEsbuild,
      entryPoints: [resolve(rootDir, 'src/content/runner.ts')],
      outfile: resolve(distDir, 'content/runner.js'),
      format: 'iife',
    })
    await Promise.all([ctxBg.watch(), ctxBridge.watch(), ctxRunner.watch()])
    console.log('Watching extension scripts...')
  } else {
    await Promise.all([
      esbuild.build({
        ...commonEsbuild,
        entryPoints: [resolve(rootDir, 'src/background/index.ts')],
        outfile: resolve(distDir, 'background.js'),
        format: 'esm',
      }),
      esbuild.build({
        ...commonEsbuild,
        entryPoints: [resolve(rootDir, 'src/content/bridge.ts')],
        outfile: resolve(distDir, 'content/bridge.js'),
        format: 'iife',
      }),
      esbuild.build({
        ...commonEsbuild,
        entryPoints: [resolve(rootDir, 'src/content/runner.ts')],
        outfile: resolve(distDir, 'content/runner.js'),
        format: 'iife',
      }),
    ])
  }
}

buildExtension().catch((err) => {
  console.error(err)
  process.exit(1)
})
