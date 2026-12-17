import { describe, expect, it } from 'vitest'
import { filterDocs, searchDocs, toggleTag } from './search'
import { parseDoc } from './parse'

const doc = (id: string, title: string, tags: string, type = 'Concept') =>
  parseDoc(`${id}.md`, `---\ntype: ${type}\ntitle: ${title}\ntags: [${tags}]\n---\n`)

const DOCS = [
  doc('js-event-loop', 'JavaScript 이벤트 루프와 마이크로태스크', 'frontend, javascript, event-loop'),
  doc('netty', 'Netty EventLoop와 채널', 'backend, netty, event-loop'),
  doc('db-row', '행 지향·열 지향 저장 방식', 'backend, database, mysql', 'Comparison'),
  doc('db-sec', 'MySQL 보조 인덱스', 'backend, database, mysql', 'Comparison'),
]

describe('searchDocs', () => {
  it('제목에 검색어가 들어간 문서를 대소문자 없이 찾는다', () => {
    expect(searchDocs(DOCS, 'mysql').titles.map((d) => d.id)).toEqual(['db-sec'])
    expect(searchDocs(DOCS, '이벤트').titles.map((d) => d.id)).toEqual(['js-event-loop'])
  })

  it('공백으로 나눈 단어가 모두 들어간 제목만 찾는다', () => {
    expect(searchDocs(DOCS, '지향 저장').titles.map((d) => d.id)).toEqual(['db-row'])
  })

  it('#으로 시작하면 태그 이름으로 찾는다', () => {
    const r = searchDocs(DOCS, '#event')
    expect(r.titles).toEqual([])
    expect(r.tags).toEqual([{ tag: 'event-loop', docs: ['js-event-loop', 'netty'] }])
  })

  it('일반 검색어도 태그와 일치하면 태그 결과로 함께 보여 준다', () => {
    expect(searchDocs(DOCS, 'netty').tags.map((t) => t.tag)).toEqual(['netty'])
  })

  it('빈 검색어는 결과가 없다', () => {
    expect(searchDocs(DOCS, '  ')).toEqual({ titles: [], tags: [] })
  })
})

describe('filterDocs', () => {
  it('고른 태그를 모두 가진 문서만 남긴다', () => {
    expect(filterDocs(DOCS, { tags: ['backend', 'database'], type: null }).map((d) => d.id)).toEqual(['db-row', 'db-sec'])
  })

  it('문서 유형으로도 좁힌다', () => {
    expect(filterDocs(DOCS, { tags: ['backend'], type: 'Concept' }).map((d) => d.id)).toEqual(['netty'])
  })

  it('아무것도 고르지 않으면 모두 보여 준다', () => {
    expect(filterDocs(DOCS, { tags: [], type: null })).toHaveLength(4)
  })
})

describe('toggleTag', () => {
  it('분야 태그는 하나만 고른다. 다른 분야를 누르면 바꾼다', () => {
    expect(toggleTag(['backend'], 'devops')).toEqual(['devops'])
  })

  it('고른 분야를 다시 누르면 해제한다', () => {
    expect(toggleTag(['backend', 'mysql'], 'backend')).toEqual(['mysql'])
  })

  it('분야를 바꿔도 세부 태그는 그대로 둔다', () => {
    expect(toggleTag(['backend', 'mysql'], 'devops')).toEqual(['mysql', 'devops'])
  })

  it('세부 태그는 여러 개 고를 수 있다', () => {
    expect(toggleTag(['backend', 'mysql'], 'database')).toEqual(['backend', 'mysql', 'database'])
    expect(toggleTag(['mysql', 'database'], 'mysql')).toEqual(['database'])
  })
})
