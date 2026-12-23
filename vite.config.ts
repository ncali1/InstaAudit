import { createHash } from 'crypto'
import { readdirSync, readFileSync } from 'fs'
import { resolve } from 'path'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

/** Builds the two Instagram scan scripts from one copy of the scan code.
 *  - `virtual:console-script` is the paste-in-console script, as a string, for the Copy button.
 *  - `/instaaudit.user.js` is the Tampermonkey userscript, served in dev and emitted on build. */
function instaScripts(): Plugin {
  const paths = {
    core: resolve('src/scripts/scan-core.js'),
    console: resolve('src/scripts/console.template.js'),
    userscript: resolve('src/scripts/userscript.template.js')
  }
  const read = (path: string): string => readFileSync(path, 'utf-8')
  const assemble = (template: string): string =>
    read(template).replace('/* @@SCAN_CORE@@ */', () => read(paths.core).trimEnd())

  const VIRTUAL = 'virtual:console-script'
  const RESOLVED = '\0' + VIRTUAL

  return {
    name: 'insta-scripts',
    resolveId(id) {
      return id === VIRTUAL ? RESOLVED : undefined
    },
    load(id) {
      if (id !== RESOLVED) return undefined
      for (const path of Object.values(paths)) this.addWatchFile(path)
      return `export default ${JSON.stringify(assemble(paths.console))}`
    },
    configureServer(server) {
      server.middlewares.use('/instaaudit.user.js', (_req, res) => {
        res.setHeader('Content-Type', 'text/javascript; charset=utf-8')
        res.end(assemble(paths.userscript))
      })
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'instaaudit.user.js',
        source: assemble(paths.userscript)
      })
    }
  }
}

/** Writes `sw.js`, which keeps the whole app for use without a connection: everything the build
 *  makes and everything in public/, but not the userscript, which is for another place. */
function offlineCopy(): Plugin {
  return {
    name: 'offline-copy',
    apply: 'build',
    generateBundle: {
      // After Vite has added the page itself.
      order: 'post',
      handler(_options, bundle) {
        const contents = new Map<string, string | Uint8Array>()
        for (const [name, file] of Object.entries(bundle)) {
          if (name.endsWith('.user.js')) continue
          contents.set(name, file.type === 'chunk' ? file.code : file.source)
        }
        for (const name of readdirSync('public')) contents.set(name, readFileSync(`public/${name}`))
        const worker = readFileSync('src/sw.js', 'utf-8')

        const hash = createHash('sha256').update(worker)
        const names = [...contents.keys()].sort()
        for (const name of names) hash.update(name).update(contents.get(name) as string)
        // The page is kept under the address it is opened at.
        const files = names.map((name) => (name === 'index.html' ? './' : name))
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: worker
            .replace('@@VERSION@@', () => hash.digest('hex').slice(0, 12))
            .replace("['@@FILES@@']", () => JSON.stringify(files, null, 2))
        })
      }
    }
  }
}

export default defineConfig({
  // Relative asset paths, so the built site works from a domain root or a sub-folder alike.
  base: './',
  resolve: {
    alias: {
      '@shared': resolve('src/shared')
    }
  },
  build: {
    outDir: 'site'
  },
  test: {
    // Test files that share a module race on Windows when run in parallel (EBUSY on the
    // transform cache), and the suite is small enough that running them in turn costs nothing.
    fileParallelism: false
  },
  plugins: [react(), instaScripts(), offlineCopy()]
})
