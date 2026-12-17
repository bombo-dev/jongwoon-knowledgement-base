import { describe, expect, it } from 'vitest'
import { mapPool } from './pool'

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))

describe('mapPool', () => {
  it('동시에 실행되는 작업이 limit을 넘지 않는다', async () => {
    let running = 0
    let peak = 0
    const items = Array.from({ length: 30 }, (_, i) => i)

    await mapPool(items, 8, async (n) => {
      running++
      peak = Math.max(peak, running)
      await delay(5 + (n % 3))
      running--
      return n
    })

    expect(peak).toBe(8)
  })

  it('결과를 입력 순서대로 돌려준다', async () => {
    const result = await mapPool([30, 10, 20], 2, async (ms) => {
      await delay(ms)
      return ms * 2
    })
    expect(result.map((r) => r.ok && r.value)).toEqual([60, 20, 40])
  })

  it('끝난 작업마다 진행 상황을 알린다', async () => {
    const seen: number[] = []
    await mapPool([1, 2, 3], 8, async (n) => n, (done, total) => {
      seen.push(done)
      expect(total).toBe(3)
    })
    expect(seen).toEqual([1, 2, 3])
  })

  it('한 작업이 실패해도 나머지는 끝까지 수행하고 실패를 결과에 담는다', async () => {
    const result = await mapPool([1, 2, 3], 2, async (n) => {
      if (n === 2) throw new Error('boom')
      return n
    })
    expect(result[0]).toEqual({ ok: true, value: 1 })
    expect(result[1]).toMatchObject({ ok: false })
    expect(result[2]).toEqual({ ok: true, value: 3 })
  })
})
