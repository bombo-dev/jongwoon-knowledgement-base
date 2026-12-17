import { useEffect, useMemo, useRef, useState } from 'react'
import type { KbIndex } from '../lib/indexer'
import { searchDocs } from '../lib/search'

interface Props {
  index: KbIndex
  onClose: () => void
  onOpen: (id: string) => void
  onTag: (tag: string) => void
}

type Item = { kind: 'doc'; id: string; label: string; hint: string } | { kind: 'tag'; tag: string; label: string; hint: string }

export function Palette({ index, onClose, onOpen, onTag }: Props) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => input.current?.focus(), [])

  const items = useMemo<Item[]>(() => {
    const r = searchDocs(index.docs, query)
    return [
      ...r.titles.map((d) => ({ kind: 'doc' as const, id: d.id, label: d.title, hint: `#${d.domain}` })),
      ...r.tags.map((t) => ({ kind: 'tag' as const, tag: t.tag, label: `#${t.tag}`, hint: `문서 ${t.docs.length}건` })),
    ]
  }, [index, query])

  const choose = (item: Item | undefined) => {
    if (!item) return
    if (item.kind === 'doc') onOpen(item.id)
    else onTag(item.tag)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose()
    else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(a + 1, items.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter') choose(items[active])
  }

  return (
    <div className="palette-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="문서 검색" onKeyDown={onKeyDown}>
        <label className="palette-input">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <span className="sr-only">제목 또는 #태그</span>
          <input
            ref={input}
            type="search"
            value={query}
            placeholder="제목 검색, #으로 태그 검색"
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
            role="combobox"
            aria-expanded={items.length > 0}
            aria-controls="palette-results"
            aria-activedescendant={items[active] ? `palette-item-${active}` : undefined}
          />
          <kbd>esc</kbd>
        </label>
        <ul id="palette-results" role="listbox" className="palette-results">
          {items.map((item, i) => (
            <li
              key={`${item.kind}-${item.label}`}
              id={`palette-item-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(item)}
            >
              <span className={item.kind === 'tag' ? 'tag-result' : ''}>{item.label}</span>
              <span className="muted small">{item.hint}</span>
            </li>
          ))}
          {query.trim() && items.length === 0 && <li className="muted pad">일치하는 문서가 없습니다.</li>}
        </ul>
        <div className="palette-foot">
          <span>↑↓ 이동</span>
          <span>↵ 열기</span>
          <span># 입력 시 태그 검색</span>
        </div>
      </div>
    </div>
  )
}
