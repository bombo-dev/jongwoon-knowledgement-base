import { describe, expect, it } from 'vitest'
import { parseDoc } from './parse'

const SAMPLE = `---
type: Comparison
title: 행 지향·열 지향 저장 방식
description: 세 엔진 비교
tags: [backend, database, mysql]
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-11-17T14:47:54Z }
resource: /pages/db-row-vs-column-storage.html
sources:
  - id: ch
    resource: https://clickhouse.com/docs
    title: ClickHouse Docs
---

# Summary

본문 안의 [ClickHouse](/clickhouse-mergetree.md) 링크.[^ch]

# Related

- [인터랙티브 페이지](/pages/db-row-vs-column-storage.html): 버튼으로 바꿔 본다
- [ClickHouse 동작 원리](/clickhouse-mergetree.md): 바탕 문서
- [보조 인덱스](/db-secondary-index-vs-partition-key.md) — 후속 질문
- [외부 문서](https://example.com) 외부 링크는 연결로 치지 않는다

[^ch]: ClickHouse Docs
`

describe('parseDoc', () => {
  const doc = parseDoc('db-row-vs-column-storage.md', SAMPLE)

  it('파일 경로에서 Concept ID를 만든다', () => {
    expect(doc.id).toBe('db-row-vs-column-storage')
  })

  it('frontmatter의 흐름 맵과 중첩 목록을 읽는다', () => {
    expect(doc.title).toBe('행 지향·열 지향 저장 방식')
    expect(doc.type).toBe('Comparison')
    expect(doc.status).toBe('draft')
    expect(doc.tags).toEqual(['backend', 'database', 'mysql'])
    expect(doc.domain).toBe('backend')
  })

  it('본문에서 frontmatter를 뺀다', () => {
    expect(doc.body.startsWith('\n# Summary')).toBe(true)
  })

  it('다른 문서로 가는 링크를 중복 없이 모으고, Related 줄의 설명을 붙인다', () => {
    expect(doc.links).toEqual([
      { target: 'clickhouse-mergetree', note: '바탕 문서' },
      { target: 'db-secondary-index-vs-partition-key', note: '후속 질문' },
    ])
  })

  it('resource와 본문의 HTML 페이지를 중복 없이 모은다', () => {
    expect(doc.pages).toEqual(['pages/db-row-vs-column-storage.html'])
  })

  it('링크 뒤에 조사가 바로 붙은 Related 줄은 문장 전체를 설명으로 쓴다', () => {
    const d = parseDoc('a.md', '# Related\n\n- [Promise와 async/await](/p.md)는 큐에 콜백을 넣는 쪽이다.\n- [B](/b.md) (괄호 설명)\n')
    expect(d.links).toEqual([
      { target: 'p', note: 'Promise와 async/await는 큐에 콜백을 넣는 쪽이다.' },
      { target: 'b', note: '괄호 설명' },
    ])
  })

  it('코드 블록과 인라인 코드 안의 링크는 연결로 치지 않는다', () => {
    const text = '# Related\n- [A](/a.md)\n\n```md\n- [예시](/new-topic.md)\n```\n\n예: `[CPU](/linux-cpu.md)`\n'
    expect(parseDoc('g.md', text).links.map((l) => l.target)).toEqual(['a'])
  })

  it('첫 frontmatter만 읽고 본문 안의 예시 frontmatter는 무시한다', () => {
    const text = `---\ntype: Guide\ntitle: 지침\ntags: [meta]\n---\n\n\`\`\`yaml\n---\ntitle: 예시\n---\n\`\`\`\n`
    const g = parseDoc('README.md', text)
    expect(g.title).toBe('지침')
    expect(g.id).toBe('README')
  })

  it('frontmatter가 없으면 파일 이름을 제목으로 쓴다', () => {
    const d = parseDoc('note.md', '# 그냥 글')
    expect(d.title).toBe('note')
    expect(d.tags).toEqual([])
    expect(d.domain).toBe('general')
  })
})
