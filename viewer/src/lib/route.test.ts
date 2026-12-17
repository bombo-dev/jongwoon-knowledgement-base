import { describe, expect, it } from 'vitest'
import { parseHash, toHash } from './route'

describe('route', () => {
  it('빈 해시는 문서 목록 화면이다', () => {
    expect(parseHash('')).toEqual({ view: 'docs', id: null, tab: 'doc', page: null })
  })

  it('문서와 탭, HTML 페이지를 읽는다', () => {
    expect(parseHash('#/doc/js-event-loop?tab=html&page=pages%2Fjs.html')).toEqual({
      view: 'docs', id: 'js-event-loop', tab: 'html', page: 'pages/js.html',
    })
  })

  it('알 수 없는 탭은 문서 탭으로 본다', () => {
    expect(parseHash('#/doc/a?tab=zzz').tab).toBe('doc')
  })

  it('그래프 화면과 선택한 문서를 읽는다', () => {
    expect(parseHash('#/graph/a')).toEqual({ view: 'graph', id: 'a', tab: 'doc', page: null })
  })

  it('toHash는 parseHash와 왕복한다', () => {
    const r = { view: 'docs', id: 'README', tab: 'split', page: 'pages/x.html' } as const
    expect(parseHash(toHash(r))).toEqual(r)
    expect(toHash({ view: 'docs', id: 'a', tab: 'doc', page: null })).toBe('#/doc/a')
  })
})
