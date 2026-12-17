import { parse as parseYaml } from 'yaml'

export const DOMAIN_TAGS = ['backend', 'devops', 'frontend', 'general', 'meta'] as const

export interface DocLink {
  /** 대상 문서의 Concept ID */
  target: string
  /** # Related 줄에 적힌 관계 설명 */
  note: string
}

export interface Doc {
  id: string
  path: string
  title: string
  description: string
  type: string
  status: string
  tags: string[]
  /** 첫 태그(분야 태그). 없으면 general */
  domain: string
  body: string
  links: DocLink[]
  /** 저장소 기준 HTML 경로. 예: pages/x.html */
  pages: string[]
}

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/
const INTERNAL_LINK = /\[[^\]]*\]\((\/[^)\s#]+)(?:#[^)\s]*)?\)/g

export function parseDoc(path: string, text: string): Doc {
  const id = path.replace(/\.md$/, '')
  const match = text.match(FRONTMATTER)
  let meta: Record<string, unknown> = {}
  if (match) {
    try {
      meta = (parseYaml(match[1]) as Record<string, unknown>) ?? {}
    } catch {
      meta = {}
    }
  }
  const body = match ? text.slice(match[0].length) : text
  const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v))
  const tags = Array.isArray(meta.tags) ? meta.tags.map(str) : []

  // 코드 안의 링크는 예시일 뿐이라 연결에서 뺀다.
  const prose = body.replace(/^(```|~~~)[\s\S]*?^\1/gm, '').replace(/`[^`\n]*`/g, '')
  const notes = relatedNotes(prose)
  const links: DocLink[] = []
  const pages: string[] = []
  const resource = str(meta.resource)
  if (resource.startsWith('/pages/')) pages.push(resource.slice(1))

  for (const [, href] of prose.matchAll(INTERNAL_LINK)) {
    if (href.endsWith('.md')) {
      const target = href.slice(1, -3)
      if (target !== id && !links.some((l) => l.target === target)) {
        links.push({ target, note: notes.get(href) ?? '' })
      }
    } else if (href.startsWith('/pages/') && !pages.includes(href.slice(1))) {
      pages.push(href.slice(1))
    }
  }

  return {
    id,
    path,
    title: str(meta.title) || id,
    description: str(meta.description),
    type: str(meta.type),
    status: str(meta.status),
    tags,
    domain: tags[0] && (DOMAIN_TAGS as readonly string[]).includes(tags[0]) ? tags[0] : 'general',
    body,
    links,
    pages,
  }
}

/** # Related 절의 "- [이름](/x.md): 설명" 줄에서 링크별 설명을 뽑는다. */
function relatedNotes(body: string): Map<string, string> {
  const notes = new Map<string, string>()
  const section = body.split(/^# Related\s*$/m)[1]?.split(/^# /m)[0] ?? ''
  for (const line of section.split('\n')) {
    const m = line.match(/^\s*-\s*\[([^\]]*)\]\((\/[^)\s]+)\)(\s*)(.*)$/)
    if (!m) continue
    const [, label, href, space, rest] = m
    // "[이름](/x.md)는 …"처럼 링크와 문장이 붙어 있으면 문장 전체가 설명이다.
    const note =
      !space && rest && !/^[:—–(-]/.test(rest)
        ? `${label}${rest}`
        : rest
            .replace(/^[:—–-]\s*/, '')
            .replace(/^\((.*)\)$/, '$1')
            .trim()
    notes.set(href, note.trim())
  }
  return notes
}
