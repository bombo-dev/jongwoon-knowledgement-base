import { DOMAIN_TAGS, type Doc } from '../lib/parse'
import type { KbIndex } from '../lib/indexer'

interface Props {
  index: KbIndex
  doc: Doc
  onOpen: (id: string) => void
  onPage: (page: string) => void
}

export function RelatedRail({ index, doc, onOpen, onPage }: Props) {
  const backlinks = index.backlinks.get(doc.id) ?? []
  const linked = new Set([doc.id, ...doc.links.map((l) => l.target), ...backlinks])
  const subtags = doc.tags.filter((t) => !(DOMAIN_TAGS as readonly string[]).includes(t))
  const sameTag = index.docs
    .filter((d) => !linked.has(d.id))
    .map((d) => ({ d, score: d.tags.filter((t) => subtags.includes(t)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)

  return (
    <aside className="rail" aria-label="연결 문서">
      <section>
        <h2 className="label">이 문서가 가리키는 문서 · {doc.links.length}</h2>
        {doc.links.map((l) => {
          const target = index.byId.get(l.target)
          return target ? (
            <button key={l.target} className="rail-card" onClick={() => onOpen(l.target)}>
              <span className="rail-title">{target.title}</span>
              {l.note && <span className="rail-note">{l.note}</span>}
            </button>
          ) : (
            <div key={l.target} className="rail-card ghost" title="링크는 있지만 아직 쓰지 않은 문서">
              <span className="rail-title">{l.target}</span>
              <span className="rail-note">아직 쓰지 않음{l.note ? ` · ${l.note}` : ''}</span>
            </div>
          )
        })}
        {doc.links.length === 0 && <p className="muted small">없음</p>}
      </section>
      <section>
        <h2 className="label">이 문서를 가리키는 문서 · {backlinks.length}</h2>
        {backlinks.map((id) => (
          <button key={id} className="rail-link" onClick={() => onOpen(id)}>
            ← {index.byId.get(id)?.title ?? id}
          </button>
        ))}
        {backlinks.length === 0 && <p className="muted small">없음</p>}
      </section>
      {doc.pages.length > 0 && (
        <section>
          <h2 className="label">HTML 페이지 · {doc.pages.length}</h2>
          {doc.pages.map((p) => (
            <button key={p} className="rail-link mono" onClick={() => onPage(p)}>
              ▣ {p.replace(/^pages\//, '')}
            </button>
          ))}
        </section>
      )}
      {sameTag.length > 0 && (
        <section>
          <h2 className="label">같은 태그 문서</h2>
          {sameTag.map(({ d }) => (
            <button key={d.id} className="rail-link" onClick={() => onOpen(d.id)}>
              {d.title}
            </button>
          ))}
        </section>
      )}
    </aside>
  )
}
