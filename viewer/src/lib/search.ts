import type { Doc } from './parse'

export interface SearchResult {
  titles: Doc[]
  tags: { tag: string; docs: string[] }[]
}

export function searchDocs(docs: readonly Doc[], query: string): SearchResult {
  const q = query.trim().toLowerCase()
  if (!q) return { titles: [], tags: [] }

  const tagOnly = q.startsWith('#')
  const tagQuery = tagOnly ? q.slice(1) : q
  const words = q.split(/\s+/)

  const titles = tagOnly ? [] : docs.filter((d) => words.every((w) => d.title.toLowerCase().includes(w)))

  const tagMap = new Map<string, string[]>()
  if (tagQuery) {
    for (const d of docs) {
      for (const t of d.tags) {
        if (!t.toLowerCase().includes(tagQuery)) continue
        tagMap.set(t, [...(tagMap.get(t) ?? []), d.id])
      }
    }
  }
  const tags = [...tagMap.entries()]
    .map(([tag, ids]) => ({ tag, docs: ids }))
    .sort((a, b) => b.docs.length - a.docs.length || a.tag.localeCompare(b.tag))

  return { titles, tags }
}

export interface DocFilter {
  tags: string[]
  type: string | null
}

export function filterDocs(docs: readonly Doc[], filter: DocFilter): Doc[] {
  return docs.filter(
    (d) => filter.tags.every((t) => d.tags.includes(t)) && (!filter.type || d.type === filter.type),
  )
}
