import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Plugin } from 'vite'

const RESERVED = new Set(['index.md', 'log.md'])

interface Entry {
  path: string
  sha: string
}

/** 저장소 루트의 주제 파일(*.md)과 pages/*.html 목록을 만든다. */
function collect(root: string) {
  const sha = (p: string) => createHash('sha1').update(readFileSync(join(root, p))).digest('hex')
  const docs: Entry[] = readdirSync(root)
    .filter((f) => f.endsWith('.md') && !RESERVED.has(f))
    .sort()
    .map((path) => ({ path, sha: sha(path) }))
  const pagesDir = join(root, 'pages')
  const pages: Entry[] = existsSync(pagesDir)
    ? readdirSync(pagesDir)
        .filter((f) => f.endsWith('.html'))
        .sort()
        .map((f) => `pages/${f}`)
        .map((path) => ({ path, sha: sha(path) }))
    : []
  return { docs, pages }
}

const TYPES: Record<string, string> = {
  '.md': 'text/markdown; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
}

/**
 * 지식 저장소의 파일을 /content/ 아래에 내보낸다.
 * dev 서버에서는 요청마다 디스크에서 읽고, build에서는 dist/content/로 복사한다.
 */
export function kbContent(repoRoot: string): Plugin {
  const root = resolve(repoRoot)
  return {
    name: 'kb-content',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = decodeURIComponent((req.url ?? '').split('?')[0])
        if (!url.startsWith('/content/')) return next()
        const rel = url.slice('/content/'.length)
        const manifest = collect(root)
        let body: string | Buffer
        if (rel === 'manifest.json') {
          body = JSON.stringify(manifest)
        } else if ([...manifest.docs, ...manifest.pages].some((e) => e.path === rel)) {
          body = readFileSync(join(root, rel))
        } else {
          res.statusCode = 404
          return res.end('not found')
        }
        res.setHeader('Content-Type', TYPES[rel.slice(rel.lastIndexOf('.'))] ?? 'application/octet-stream')
        res.setHeader('Cache-Control', 'no-cache')
        res.end(body)
      })
    },
    generateBundle() {
      const manifest = collect(root)
      for (const e of [...manifest.docs, ...manifest.pages]) {
        this.emitFile({ type: 'asset', fileName: `content/${e.path}`, source: readFileSync(join(root, e.path)) })
      }
      this.emitFile({ type: 'asset', fileName: 'content/manifest.json', source: JSON.stringify(manifest) })
    },
  }
}
