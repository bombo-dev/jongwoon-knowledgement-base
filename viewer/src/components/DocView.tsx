import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { MouseEvent, ReactNode } from 'react'
import { CONTENT } from '../hooks'
import type { KbIndex } from '../lib/indexer'
import type { Doc } from '../lib/parse'
import type { Route, Tab } from '../lib/route'

interface Props {
  index: KbIndex
  doc: Doc | null
  route: Route
  navigate: (r: Partial<Route>) => void
  onTag: (tag: string) => void
}

const TABS: { id: Tab; label: string }[] = [
  { id: 'doc', label: '문서' },
  { id: 'html', label: 'HTML 미리보기' },
  { id: 'split', label: '문서 + HTML 나란히' },
]

export function DocView({ index, doc, route, navigate, onTag }: Props) {
  if (!doc) return <Overview index={index} onOpen={(id) => navigate({ id, tab: 'doc', page: null })} />

  const hasHtml = doc.pages.length > 0
  const tab = hasHtml ? route.tab : 'doc'
  const page = route.page && doc.pages.includes(route.page) ? route.page : doc.pages[0]

  return (
    <main className="doc-view">
      <div className="doc-head">
        <div className="mono muted small">/{doc.path}</div>
        <h1>{doc.title}</h1>
        <div className="chips">
          {doc.tags.map((t, i) => (
            <button key={t} className={`chip pill ${i === 0 ? 'strong' : ''}`} onClick={() => onTag(t)}>
              #{t}
            </button>
          ))}
          {doc.status && <span className={`badge status-${doc.status}`}>{doc.status}</span>}
        </div>
        <div className="tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              disabled={t.id !== 'doc' && !hasHtml}
              title={t.id !== 'doc' && !hasHtml ? '이 문서에는 HTML 페이지가 없습니다' : undefined}
              onClick={() => navigate({ tab: t.id, page: t.id === 'doc' ? null : page })}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className={`doc-body tab-${tab}`}>
        {tab !== 'html' && (
          <article className="markdown">
            <DocMarkdown doc={doc} index={index} navigate={navigate} />
          </article>
        )}
        {tab !== 'doc' && page && (
          <HtmlFrame
            page={page}
            pages={doc.pages}
            onPick={(p) => navigate({ page: p })}
          />
        )}
      </div>
    </main>
  )
}

function DocMarkdown({ doc, index, navigate }: { doc: Doc; index: KbIndex; navigate: Props['navigate'] }) {
  return (
    <Markdown
      remarkPlugins={[remarkGfm]}
      components={{
        a({ href = '', children }) {
          return <DocLink href={href} doc={doc} index={index} navigate={navigate}>{children}</DocLink>
        },
        table({ children }) {
          return (
            <div className="table-wrap">
              <table>{children}</table>
            </div>
          )
        },
      }}
    >
      {doc.body}
    </Markdown>
  )
}

function DocLink({ href, children, index, navigate }: { href: string; children: ReactNode; doc: Doc; index: KbIndex; navigate: Props['navigate'] }) {
  const md = href.match(/^\/([^#?]+)\.md(?:#.*)?$/)
  if (md) {
    const exists = index.byId.has(md[1])
    if (!exists) {
      return (
        <span className="missing-link" title="아직 쓰지 않은 문서">
          {children}
        </span>
      )
    }
    return (
      <a href={`#/doc/${encodeURIComponent(md[1])}`}>{children}</a>
    )
  }
  if (href.startsWith('/pages/')) {
    const page = href.slice(1)
    return (
      <a
        href="#"
        onClick={(e) => {
          e.preventDefault()
          navigate({ tab: 'html', page })
        }}
      >
        {children} ▣
      </a>
    )
  }
  if (href.startsWith('#')) {
    const onClick = (e: MouseEvent) => {
      e.preventDefault()
      document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
    return (
      <a href={href} onClick={onClick}>
        {children}
      </a>
    )
  }
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  )
}

function HtmlFrame({ page, pages, onPick }: { page: string; pages: string[]; onPick: (p: string) => void }) {
  const src = `${CONTENT}${page}`
  return (
    <section className="frame" aria-label="HTML 미리보기">
      <div className="frame-bar">
        {pages.length > 1 ? (
          <label className="mono small">
            <span className="sr-only">HTML 페이지 선택</span>
            <select value={page} onChange={(e) => onPick(e.target.value)}>
              {pages.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <span className="mono small">{page}</span>
        )}
        <a className="small push" href={src} target="_blank" rel="noreferrer">
          새 탭에서 열기 ↗
        </a>
      </div>
      <iframe key={src} title={page} src={src} loading="lazy" />
    </section>
  )
}

function Overview({ index, onOpen }: { index: KbIndex; onOpen: (id: string) => void }) {
  const withHtml = index.docs.filter((d) => d.pages.length > 0)
  return (
    <main className="doc-view overview">
      <h1>지식 저장소</h1>
      <p className="muted">
        문서 {index.docs.length}개 · 태그 {index.tagCounts.length}개 · HTML 페이지 {index.pages.length}개 · 아직 쓰지 않은 문서{' '}
        {index.missing.length}개
      </p>
      <p>왼쪽에서 태그를 고르거나 ⌘K로 제목을 검색하세요.</p>
      <h2>HTML 페이지가 있는 문서</h2>
      <ul className="plain">
        {withHtml.map((d) => (
          <li key={d.id}>
            <button className="link-btn" onClick={() => onOpen(d.id)}>
              {d.title}
            </button>
          </li>
        ))}
      </ul>
    </main>
  )
}
