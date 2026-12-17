export type Settled<R> = { ok: true; value: R } | { ok: false; error: unknown }

/**
 * items를 최대 limit개씩 동시에 처리한다. 결과는 입력 순서를 지키고,
 * 한 작업이 실패해도 나머지는 계속 처리한다.
 */
export async function mapPool<T, R>(
  items: readonly T[],
  limit: number,
  task: (item: T, index: number) => Promise<R>,
  onProgress?: (done: number, total: number) => void,
): Promise<Settled<R>[]> {
  const results = new Array<Settled<R>>(items.length)
  let next = 0
  let done = 0

  async function worker() {
    while (next < items.length) {
      const i = next++
      try {
        results[i] = { ok: true, value: await task(items[i], i) }
      } catch (error) {
        results[i] = { ok: false, error }
      }
      onProgress?.(++done, items.length)
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, worker)
  await Promise.all(workers)
  return results
}
