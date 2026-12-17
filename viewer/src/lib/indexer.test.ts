import { describe, expect, it } from 'vitest'
import { buildIndex, type Manifest } from './indexer'
import type { Doc } from './parse'

const md = (title: string, tags: string, related = '') =>
  `---\ntype: Concept\ntitle: ${title}\ntags: [${tags}]\nstatus: draft\n---\n\n# Related\n${related}\n`

const FILES: Record<string, string> = {
  'a.md': md('문서 A', 'backend, mysql', '- [B](/b.md): 후속\n- [없음](/ghost.md): 아직 안 씀'),
  'b.md': md('문서 B', 'backend, cassandra', '- [A](/a.md)'),
  'c.md': md('문서 C', 'devops, linux'),
}

const manifest = (shas: Record<string, string>): Manifest => ({
  docs: Object.entries(shas).map(([path, sha]) => ({ path, sha })),
  pages: [],
})

function memoryStore() {
  const data = new Map<string, string>()
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }
}

describe('buildIndex', () => {
  it('문서마다 백링크와 아직 쓰지 않은 문서를 계산한다', async () => {
    const idx = await buildIndex({
      loadManifest: async () => manifest({ 'a.md': '1', 'b.md': '1', 'c.md': '1' }),
      loadText: async (p) => FILES[p],
      store: memoryStore(),
    })

    expect(idx.docs.map((d: Doc) => d.id)).toEqual(['a', 'b', 'c'])
    expect(idx.backlinks.get('a')).toEqual(['b'])
    expect(idx.backlinks.get('b')).toEqual(['a'])
    expect(idx.missing).toEqual(['ghost'])
  })

  it('태그별 문서 수를 많은 순으로 센다', async () => {
    const idx = await buildIndex({
      loadManifest: async () => manifest({ 'a.md': '1', 'b.md': '1', 'c.md': '1' }),
      loadText: async (p) => FILES[p],
      store: memoryStore(),
    })
    expect(idx.tagCounts[0]).toEqual({ tag: 'backend', count: 2 })
  })

  it('sha가 같은 파일은 캐시를 쓰고, 바뀐 파일만 다시 받는다', async () => {
    const store = memoryStore()
    const fetched: string[] = []
    const loadText = async (p: string) => {
      fetched.push(p)
      return FILES[p]
    }
    await buildIndex({ loadManifest: async () => manifest({ 'a.md': '1', 'b.md': '1' }), loadText, store })
    fetched.length = 0

    await buildIndex({ loadManifest: async () => manifest({ 'a.md': '1', 'b.md': '2', 'c.md': '1' }), loadText, store })
    expect(fetched.sort()).toEqual(['b.md', 'c.md'])
  })

  it('manifest에서 빠진 문서는 인덱스에서도 빠진다', async () => {
    const store = memoryStore()
    const loadText = async (p: string) => FILES[p]
    await buildIndex({ loadManifest: async () => manifest({ 'a.md': '1', 'c.md': '1' }), loadText, store })
    const idx = await buildIndex({ loadManifest: async () => manifest({ 'c.md': '1' }), loadText, store })
    expect(idx.docs.map((d) => d.id)).toEqual(['c'])
  })

  it('한 번에 최대 8건씩 받고 진행 상황을 알린다', async () => {
    const shas = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`d${i}.md`, '1']))
    let running = 0
    let peak = 0
    const progress: number[] = []
    await buildIndex({
      loadManifest: async () => manifest(shas),
      loadText: async () => {
        running++
        peak = Math.max(peak, running)
        await new Promise((r) => setTimeout(r, 3))
        running--
        return md('x', 'general')
      },
      store: memoryStore(),
      onProgress: (done, total) => progress.push(done * 100 + total),
    })
    expect(peak).toBe(8)
    expect(progress.at(-1)).toBe(20 * 100 + 20)
  })
})
