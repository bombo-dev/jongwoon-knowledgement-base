import { useMemo, useState } from 'react'
import { forceCenter, forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationNodeDatum } from 'd3-force'
import type { KbIndex } from '../lib/indexer'
import { DOMAIN_TAGS } from '../lib/parse'
import { CONTENT } from '../hooks'

interface Props {
  index: KbIndex
  selected: string | null
  onSelect: (id: string) => void
  onOpen: (id: string) => void
}

interface Node extends SimulationNodeDatum {
  id: string
  label: string
  domain: string
  ghost: boolean
}

const W = 1000
const H = 720

function layout(index: KbIndex) {
  const nodes: Node[] = [
    ...index.docs.map((d) => ({ id: d.id, label: d.title, domain: d.domain, ghost: false })),
    ...index.missing.map((id) => ({ id, label: id, domain: 'none', ghost: true })),
  ]
  const seen = new Set<string>()
  const links: { source: string; target: string }[] = []
  for (const d of index.docs) {
    for (const l of d.links) {
      const key = [d.id, l.target].sort().join('|')
      if (seen.has(key)) continue
      seen.add(key)
      links.push({ source: d.id, target: l.target })
    }
  }
  // 같은 분야끼리 모이도록 분야별 중심점을 둔다.
  const anchors = Object.fromEntries(
    [...DOMAIN_TAGS, 'none'].map((t, i, all) => {
      const a = (i / all.length) * Math.PI * 2
      return [t, { x: W / 2 + Math.cos(a) * 260, y: H / 2 + Math.sin(a) * 210 }]
    }),
  )
  const sim = forceSimulation(nodes)
    // forceLink는 source/target을 노드 객체로 바꿔 쓰므로 복사본을 넘긴다.
    .force('link', forceLink<Node, { source: string; target: string }>(links.map((l) => ({ ...l }))).id((n) => n.id).distance(90))
    .force('charge', forceManyBody().strength(-260))
    .force('center', forceCenter(W / 2, H / 2))
    .force('x', forceX<Node>((n) => anchors[n.domain]?.x ?? W / 2).strength(0.08))
    .force('y', forceY<Node>((n) => anchors[n.domain]?.y ?? H / 2).strength(0.08))
    .force('collide', forceCollide(46))
    .stop()
  for (let i = 0; i < 300; i++) sim.tick()
  for (const n of nodes) {
    n.x = Math.max(80, Math.min(W - 80, n.x ?? 0))
    n.y = Math.max(30, Math.min(H - 30, n.y ?? 0))
  }
  const pos = new Map(nodes.map((n) => [n.id, n]))
  return {
    nodes,
    edges: links.map((l) => ({ a: pos.get(l.source)!, b: pos.get(l.target)! })),
  }
}

const short = (s: string) => (s.length > 18 ? `${s.slice(0, 17)}…` : s)

export function GraphView({ index, selected, onSelect, onOpen }: Props) {
  const { nodes, edges } = useMemo(() => layout(index), [index])
  const [hidden, setHidden] = useState<string[]>([])
  const doc = selected ? index.byId.get(selected) : undefined
  const near = new Set<string>()
  if (selected) {
    near.add(selected)
    for (const e of edges) {
      if (e.a.id === selected) near.add(e.b.id)
      if (e.b.id === selected) near.add(e.a.id)
    }
  }
  const visible = (n: Node) => !hidden.includes(n.domain)

  return (
    <div className="graph-layout">
      <main className="graph" aria-label="문서 연결 그래프">
        <div className="graph-filters">
          {DOMAIN_TAGS.map((t) => (
            <button
              key={t}
              className="chip pill"
              aria-pressed={!hidden.includes(t)}
              onClick={() => setHidden((h) => (h.includes(t) ? h.filter((x) => x !== t) : [...h, t]))}
            >
              <i className={`dot dot-${t}`} aria-hidden="true" />
              {t}
            </button>
          ))}
          <span className="muted small">점 색 = 분야 · 점선 = 아직 쓰지 않은 문서</span>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="문서와 # Related 링크 관계">
          {edges.filter((e) => visible(e.a) && visible(e.b)).map((e) => {
            const hot = selected && (e.a.id === selected || e.b.id === selected)
            return (
              <line
                key={`${e.a.id}-${e.b.id}`}
                x1={e.a.x}
                y1={e.a.y}
                x2={e.b.x}
                y2={e.b.y}
                className={`edge ${hot ? 'hot' : ''} ${e.a.ghost || e.b.ghost ? 'ghost' : ''}`}
              />
            )
          })}
          {nodes.filter(visible).map((n) => (
            <g
              key={n.id}
              className={`node ${n.ghost ? 'ghost' : ''} ${n.id === selected ? 'sel' : ''} ${selected && !near.has(n.id) ? 'dim' : ''}`}
              transform={`translate(${n.x},${n.y})`}
              role={n.ghost ? undefined : 'button'}
              tabIndex={n.ghost ? undefined : 0}
              aria-label={n.ghost ? undefined : n.label}
              onClick={() => !n.ghost && onSelect(n.id)}
              onDoubleClick={() => !n.ghost && onOpen(n.id)}
              onKeyDown={(e) => {
                if (n.ghost || (e.key !== 'Enter' && e.key !== ' ')) return
                e.preventDefault()
                if (n.id === selected) onOpen(n.id)
                else onSelect(n.id)
              }}
            >
              <circle r={n.id === selected ? 11 : 7} className={`fill-${n.domain}`} />
              <text y={24} textAnchor="middle">
                {short(n.label)}
              </text>
              <title>{n.label}</title>
            </g>
          ))}
        </svg>
      </main>
      <aside className="graph-panel" aria-label="선택한 문서">
        {doc ? (
          <>
            <div className="mono muted small">
              {doc.type} · {doc.status}
            </div>
            <h1>{doc.title}</h1>
            {doc.description && <p className="desc">{doc.description}</p>}
            <div className="chips">
              {doc.tags.map((t) => (
                <span key={t} className="chip pill static">
                  #{t}
                </span>
              ))}
            </div>
            {doc.pages[0] && (
              <div className="frame small-frame">
                <div className="frame-bar">
                  <span className="mono small">{doc.pages[0]}</span>
                  <a className="small push" href={`#/doc/${encodeURIComponent(doc.id)}?tab=html`}>
                    크게 보기
                  </a>
                </div>
                <iframe key={doc.pages[0]} title={doc.pages[0]} src={`${CONTENT}${doc.pages[0]}`} loading="lazy" />
              </div>
            )}
            <h2 className="label">연결된 문서</h2>
            {[...near].filter((id) => id !== doc.id).map((id) => (
              <button key={id} className="rail-link" disabled={!index.byId.has(id)} onClick={() => onSelect(id)}>
                {index.byId.get(id)?.title ?? `${id} (아직 쓰지 않음)`}
              </button>
            ))}
            <button className="primary" onClick={() => onOpen(doc.id)}>
              문서 전체 읽기
            </button>
          </>
        ) : (
          <p className="muted">노드를 누르면 문서 요약과 HTML 미리보기가 여기에 나옵니다. 두 번 누르면 문서를 엽니다.</p>
        )}
      </aside>
    </div>
  )
}
