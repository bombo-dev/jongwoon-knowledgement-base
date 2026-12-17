export type Tab = 'doc' | 'html' | 'split'

export interface Route {
  view: 'docs' | 'graph'
  id: string | null
  tab: Tab
  page: string | null
}

const TABS: Tab[] = ['doc', 'html', 'split']

export function parseHash(hash: string): Route {
  const [path, query = ''] = hash.replace(/^#/, '').split('?')
  const params = new URLSearchParams(query)
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent)
  const tab = params.get('tab') as Tab | null
  return {
    view: parts[0] === 'graph' ? 'graph' : 'docs',
    id: parts[1] ?? null,
    tab: tab && TABS.includes(tab) ? tab : 'doc',
    page: params.get('page'),
  }
}

export function toHash(r: Route): string {
  const base = r.view === 'graph' ? '#/graph' : '#/doc'
  const path = r.id ? `${base}/${encodeURIComponent(r.id)}` : r.view === 'graph' ? base : '#/'
  const params = new URLSearchParams()
  if (r.tab !== 'doc') params.set('tab', r.tab)
  if (r.page) params.set('page', r.page)
  const q = params.toString()
  return q ? `${path}?${q}` : path
}
