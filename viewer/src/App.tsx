import { useEffect, useMemo, useState } from 'react'
import { useHashRoute, useKbIndex } from './hooks'
import { filterDocs } from './lib/search'
import { Header } from './components/Header'
import { TagNav } from './components/TagNav'
import { DocList } from './components/DocList'
import { DocView } from './components/DocView'
import { RelatedRail } from './components/RelatedRail'
import { Palette } from './components/Palette'
import { GraphView } from './components/GraphView'

export function App() {
  const state = useKbIndex()
  const [route, navigate] = useHashRoute()
  const [tags, setTags] = useState<string[]>([])
  const [type, setType] = useState<string | null>(null)
  const [paletteOpen, setPaletteOpen] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const index = state.index
  const visible = useMemo(() => (index ? filterDocs(index.docs, { tags, type }) : []), [index, tags, type])
  const current = (route.id && index?.byId.get(route.id)) || null

  const toggleTag = (tag: string) => setTags((t) => (t.includes(tag) ? t.filter((x) => x !== tag) : [...t, tag]))
  const openDoc = (id: string) => navigate({ view: 'docs', id, tab: 'doc', page: null })

  return (
    <div className="app">
      <Header
        state={state}
        view={route.view}
        onOpenPalette={() => setPaletteOpen(true)}
        onView={(view) => navigate({ view, tab: 'doc', page: null })}
      />
      {!index ? (
        <div className="empty">{state.error ?? '인덱스를 만드는 중입니다…'}</div>
      ) : route.view === 'graph' ? (
        <GraphView index={index} selected={route.id} onSelect={(id) => navigate({ id })} onOpen={openDoc} />
      ) : (
        <div className={`workspace ${current && current.pages.length > 0 && route.tab === 'split' ? 'focus' : ''}`}>
          <TagNav
            index={index}
            tags={tags}
            type={type}
            onToggleTag={toggleTag}
            onType={setType}
            onClear={() => {
              setTags([])
              setType(null)
            }}
          />
          <DocList docs={visible} tags={tags} type={type} currentId={route.id} onOpen={openDoc} />
          <DocView index={index} doc={current} route={route} navigate={navigate} onTag={toggleTag} />
          {current && (
            <RelatedRail
              index={index}
              doc={current}
              onOpen={openDoc}
              onPage={(page) => navigate({ tab: 'html', page })}
            />
          )}
        </div>
      )}
      {paletteOpen && index && (
        <Palette
          index={index}
          onClose={() => setPaletteOpen(false)}
          onOpen={(id) => {
            setPaletteOpen(false)
            openDoc(id)
          }}
          onTag={(tag) => {
            setPaletteOpen(false)
            setTags([tag])
            setType(null)
            navigate({ view: 'docs' })
          }}
        />
      )}
    </div>
  )
}
