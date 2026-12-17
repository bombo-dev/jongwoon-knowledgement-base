import { DOMAIN_TAGS, type Doc } from './parse'

const isDomain = (tag: string) => (DOMAIN_TAGS as readonly string[]).includes(tag)

/**
 * 태그 선택을 바꾼다. 분야 태그는 하나만 고를 수 있고(다른 분야를 누르면 바뀐다),
 * 세부 태그는 여러 개를 함께 고를 수 있다.
 */
export function toggleTag(selected: readonly string[], tag: string): string[] {
  if (selected.includes(tag)) return selected.filter((t) => t !== tag)
  const kept = isDomain(tag) ? selected.filter((t) => !isDomain(t)) : selected
  return [...kept, tag]
}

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
