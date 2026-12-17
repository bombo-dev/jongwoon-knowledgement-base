import type { IndexState } from '../hooks'
import { CONCURRENCY } from '../lib/indexer'

interface Props {
  state: IndexState
  view: 'docs' | 'graph'
  onOpenPalette: () => void
  onView: (view: 'docs' | 'graph') => void
}

export function Header({ state, view, onOpenPalette, onView }: Props) {
  const pct = state.total ? Math.round((state.done / state.total) * 100) : 0
  return (
    <header className="header">
      <a className="brand" href="#/">
        <span className="brand-mark">kb</span>
        jongwoon KB
      </a>
      <nav className="view-switch" aria-label="화면">
        <button aria-pressed={view === 'docs'} onClick={() => onView('docs')}>
          문서
        </button>
        <button aria-pressed={view === 'graph'} onClick={() => onView('graph')}>
          그래프
        </button>
      </nav>
      <button className="search-trigger" onClick={onOpenPalette}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <span>문서 제목·#태그 검색</span>
        <kbd>⌘K</kbd>
      </button>
      <div className="index-status" role="status" aria-live="polite">
        <div className="bar" aria-hidden="true">
          <div style={{ width: `${pct}%` }} />
        </div>
        {state.loading ? (
          <span>
            인덱스 갱신 중 <b className="mono">{state.done}/{state.total}</b> · 동시 {CONCURRENCY}건
          </span>
        ) : (
          <span>
            문서 <b className="mono">{state.total}</b>개 {state.error ? `· ${state.error}` : '· 최신'}
          </span>
        )}
        <button className="link-btn" onClick={state.refresh} disabled={state.loading}>
          다시 갱신
        </button>
      </div>
    </header>
  )
}
