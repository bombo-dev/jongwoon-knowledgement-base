import type { Doc } from '../lib/parse'

interface Props {
  docs: Doc[]
  tags: string[]
  type: string | null
  currentId: string | null
  onOpen: (id: string) => void
}

export function DocList({ docs, tags, type, currentId, onOpen }: Props) {
  const heading = [...tags.map((t) => `#${t}`), type].filter(Boolean).join(' · ') || '모든 문서'
  return (
    <section className="doc-list" aria-label="문서 목록">
      <div className="doc-list-head">
        <h2>{heading}</h2>
        <span className="muted">{docs.length}건</span>
      </div>
      <ul>
        {docs.map((d) => (
          <li key={d.id}>
            <button className="doc-card" aria-current={d.id === currentId ? 'page' : undefined} onClick={() => onOpen(d.id)}>
              <span className="doc-card-title">{d.title}</span>
              {d.description && <span className="doc-card-desc">{d.description}</span>}
              <span className="badges">
                {d.type && <span className="badge">{d.type}</span>}
                {d.pages.length > 0 && <span className="badge">HTML {d.pages.length}</span>}
                {d.status && <span className={`badge status-${d.status}`}>{d.status}</span>}
              </span>
            </button>
          </li>
        ))}
        {docs.length === 0 && <li className="muted pad">조건에 맞는 문서가 없습니다.</li>}
      </ul>
    </section>
  )
}
