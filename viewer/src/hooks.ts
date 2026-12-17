import { useCallback, useEffect, useState } from 'react'
import { buildIndex, type KbIndex, type Manifest } from './lib/indexer'
import { parseHash, toHash, type Route } from './lib/route'

export const CONTENT = `${import.meta.env.BASE_URL}content/`

async function fetchOk(url: string): Promise<Response> {
  const res = await fetch(url, { cache: 'no-cache' })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res
}

export interface IndexState {
  index: KbIndex | null
  done: number
  total: number
  loading: boolean
  error: string | null
  refresh: () => void
}

/** 페이지를 열 때마다 manifest를 받아 인덱스를 갱신한다. */
export function useKbIndex(): IndexState {
  const [index, setIndex] = useState<KbIndex | null>(null)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    let alive = true
    buildIndex({
      loadManifest: async () => (await (await fetchOk(`${CONTENT}manifest.json`)).json()) as Manifest,
      loadText: async (path) => (await fetchOk(`${CONTENT}${path}`)).text(),
      store: window.localStorage,
      onProgress: (done, total) => alive && setProgress({ done, total }),
    })
      .then((idx) => {
        if (!alive) return
        setIndex(idx)
        setError(idx.failed.length ? `${idx.failed.length}개 파일을 읽지 못했습니다` : null)
      })
      .catch((e: unknown) => alive && setError(String(e)))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [nonce])

  const refresh = useCallback(() => {
    setLoading(true)
    setNonce((n) => n + 1)
  }, [])

  return { index, ...progress, loading, error, refresh }
}

export function useHashRoute(): [Route, (r: Partial<Route>) => void] {
  const [route, setRoute] = useState(() => parseHash(window.location.hash))

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const navigate = useCallback((next: Partial<Route>) => {
    const r = { ...parseHash(window.location.hash), ...next }
    window.location.hash = toHash(r)
  }, [])

  return [route, navigate]
}
