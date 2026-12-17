import type { KbIndex } from '../lib/indexer'
import { DOMAIN_TAGS } from '../lib/parse'

interface Props {
  index: KbIndex
  tags: string[]
  type: string | null
  onToggleTag: (tag: string) => void
  onType: (type: string | null) => void
  onClear: () => void
}

export function TagNav({ index, tags, type, onToggleTag, onType, onClear }: Props) {
  const domains = new Set<string>(DOMAIN_TAGS)
  const domainCounts = index.tagCounts.filter((t) => domains.has(t.tag))
  const subtags = index.tagCounts.filter((t) => !domains.has(t.tag))
  const types = new Map<string, number>()
  for (const d of index.docs) if (d.type) types.set(d.type, (types.get(d.type) ?? 0) + 1)

  return (
    <nav className="tag-nav" aria-label="태그">
      <section>
        <h2 className="label">분야</h2>
        {domainCounts.map((t) => (
          <button key={t.tag} className="nav-row" aria-pressed={tags.includes(t.tag)} onClick={() => onToggleTag(t.tag)}>
            <span>
              <i className={`dot dot-${t.tag}`} aria-hidden="true" />
              {t.tag}
            </span>
            <span className="mono">{t.count}</span>
          </button>
        ))}
      </section>
      <section>
        <h2 className="label">세부 태그</h2>
        <div className="chips">
          {subtags.map((t) => (
            <button key={t.tag} className="chip" aria-pressed={tags.includes(t.tag)} onClick={() => onToggleTag(t.tag)}>
              #{t.tag} <span className="muted">{t.count}</span>
            </button>
          ))}
        </div>
      </section>
      <section>
        <h2 className="label">문서 유형</h2>
        <div className="chips">
          {[...types.entries()].map(([name, count]) => (
            <button key={name} className="chip square" aria-pressed={type === name} onClick={() => onType(type === name ? null : name)}>
              {name} {count}
            </button>
          ))}
        </div>
      </section>
      {(tags.length > 0 || type) && (
        <button className="link-btn" onClick={onClear}>
          필터 모두 지우기
        </button>
      )}
    </nav>
  )
}
