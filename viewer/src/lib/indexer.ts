import { parseDoc, type Doc } from './parse'
import { mapPool } from './pool'

export const CONCURRENCY = 8
// parse.ts의 결과 모양이나 규칙을 바꾸면 버전을 올린다. 그래야 옛 캐시를 버린다.
const CACHE_KEY = 'kb-viewer:index:v3'

export interface ManifestEntry {
  path: string
  sha: string
}

export interface Manifest {
  docs: ManifestEntry[]
  pages: ManifestEntry[]
}

export interface KbIndex {
  docs: Doc[]
  byId: Map<string, Doc>
  /** 문서 ID → 그 문서를 가리키는 문서 ID 목록 */
  backlinks: Map<string, string[]>
  /** 링크는 있지만 아직 쓰지 않은 문서 ID */
  missing: string[]
  tagCounts: { tag: string; count: number }[]
  pages: string[]
  failed: string[]
}

interface Store {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export interface BuildOptions {
  loadManifest: () => Promise<Manifest>
  loadText: (path: string) => Promise<string>
  store?: Store
  onProgress?: (done: number, total: number) => void
}

type Cache = Record<string, { sha: string; doc: Doc }>

function readCache(store?: Store): Cache {
  try {
    return JSON.parse(store?.getItem(CACHE_KEY) ?? '{}') as Cache
  } catch {
    return {}
  }
}

/**
 * manifest와 캐시를 비교해 바뀐 문서만 CONCURRENCY건씩 받아 인덱스를 다시 만든다.
 */
export async function buildIndex(opts: BuildOptions): Promise<KbIndex> {
  const manifest = await opts.loadManifest()
  const cache = readCache(opts.store)
  const nextCache: Cache = {}
  const stale = manifest.docs.filter((e) => cache[e.path]?.sha !== e.sha)
  const failed: string[] = []

  for (const e of manifest.docs) {
    if (cache[e.path]?.sha === e.sha) nextCache[e.path] = cache[e.path]
  }

  const total = manifest.docs.length
  const cached = total - stale.length
  opts.onProgress?.(cached, total)

  const results = await mapPool(
    stale,
    CONCURRENCY,
    async (e) => parseDoc(e.path, await opts.loadText(e.path)),
    (done) => opts.onProgress?.(cached + done, total),
  )
  results.forEach((r, i) => {
    if (r.ok) nextCache[stale[i].path] = { sha: stale[i].sha, doc: r.value }
    else failed.push(stale[i].path)
  })

  try {
    opts.store?.setItem(CACHE_KEY, JSON.stringify(nextCache))
  } catch {
    // 저장 공간이 부족하면 캐시 없이 동작한다.
  }

  const docs = manifest.docs
    .map((e) => nextCache[e.path]?.doc)
    .filter((d): d is Doc => Boolean(d))
    .sort((a, b) => a.id.localeCompare(b.id))
  return assemble(docs, manifest.pages.map((p) => p.path), failed)
}

export function assemble(docs: Doc[], pages: string[], failed: string[] = []): KbIndex {
  const byId = new Map(docs.map((d) => [d.id, d]))
  const backlinks = new Map<string, string[]>()
  const missing = new Set<string>()
  const tags = new Map<string, number>()

  for (const d of docs) {
    for (const l of d.links) {
      if (!byId.has(l.target)) missing.add(l.target)
      const list = backlinks.get(l.target) ?? []
      list.push(d.id)
      backlinks.set(l.target, list)
    }
    for (const t of d.tags) tags.set(t, (tags.get(t) ?? 0) + 1)
  }

  const tagCounts = [...tags.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))

  return { docs, byId, backlinks, missing: [...missing].sort(), tagCounts, pages, failed }
}
