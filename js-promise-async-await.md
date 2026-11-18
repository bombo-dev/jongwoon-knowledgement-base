---
type: Concept
title: JavaScript Promise와 async/await
description: Promise가 비동기 작업의 결과 값을 담아 then 체인으로 전달하는 방식과, async/await가 Promise 위의 문법이라는 점, 흔한 실수.
tags: [frontend, javascript, promise, async]
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-11-18T16:04:41Z }
resource: /pages/js-promise-async-await.html
sources:
  - id: mdn-promise
    resource: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise
    title: MDN — Promise
  - id: mdn-async
    resource: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function
    title: MDN — async function
---

# Summary

Promise는 비동기 작업의 결과 값을 나타내는 객체이고, then 체인은 콜백이 return한 값을 다음 콜백에 차례로 넘긴다. async/await는 Promise를 감싸는 별도 기술이 아니라 Promise 위에 만든 문법이다. Promise와 async 함수는 작업의 시작을 미루지 않고, then 콜백과 await 다음 코드만 나중에 실행한다.

# Details

## 처음 이해와 바로잡은 점

처음에는 "Promise가 async 작업을 Wrapper로 감싸서 결과 값을 순차 전달한다"고 이해했다. 절반은 맞았다.

| 이해 | 판정 | 바로잡은 내용 |
|---|---|---|
| Promise는 결과 값을 담는 Wrapper다 | 맞다 | 결과 값이 아직 없어도 Promise를 변수에 저장하고 함수에 넘길 수 있다. |
| 결과 값을 순차 전달한다 | 맞다 | 콜백이 return한 값이 다음 콜백의 인자가 된다. |
| Promise가 async를 감싼다 | 반대다 | async/await가 Promise 위의 문법이다. async 함수는 항상 Promise를 반환하고, `await`는 Promise에서 결과 값을 꺼낸다.[^mdn-async] |
| Promise가 콜백을 대신한다 | 아니다 | 여전히 `then`에 콜백을 넘긴다. 바뀌는 것은 콜백을 붙이는 위치다. 중첩 대신 체인에 한 줄씩 붙인다. |
| Promise가 작업을 비동기로 만든다 | 아니다 | `new Promise(fn)`의 `fn`은 바로(동기로) 실행된다. 나중에 실행되는 것은 then 콜백이다. |

## Promise의 상태

- `pending`에서 시작해서 `fulfilled`나 `rejected`로 한 번만 바뀐다. 바뀐 뒤에는 다시 바뀌지 않는다.[^mdn-promise]
- `then`은 콜백을 바로 실행하지 않는다. 콜백을 등록하고 새 Promise를 반환한다.
- 콜백이 Promise를 return하면, 다음 콜백은 그 Promise의 결과 값을 받는다. 그래서 `res.json()` 다음 콜백이 Promise가 아닌 객체를 받는다.

## async 함수는 첫 await까지 동기로 실행된다

async 키워드는 실행 시점을 미루지 않는다. 함수를 나누는 지점은 `await`다.

| 구간 | 실행 위치 |
|---|---|
| 첫 `await` 앞 | 콜 스택 (동기) |
| `await` 뒤 | 마이크로태스크 큐 |

## Kotlin·Java와 대응

| JavaScript | Java `CompletableFuture` | Kotlin coroutine |
|---|---|---|
| `Promise<T>` | `CompletableFuture<T>` | `Deferred<T>` |
| `.then(x => 값)` | `thenApply` | - |
| `.then(x => Promise)` | `thenCompose` | - |
| `.catch(fn)` | `exceptionally` | `try/catch` |
| `Promise.all` | `allOf` | `awaitAll()` |
| `await p` | `join()` (스레드를 막는다) | `await()` (스레드를 막지 않는다) |

- `then` 하나가 `thenApply`와 `thenCompose`를 모두 처리한다. 콜백이 Promise를 return하면 자동으로 펼친다.
- JavaScript는 스레드 1개에서 실행된다. `await`는 스레드를 막지 않고 그 async 함수만 멈춘다.

## 제품을 만들 때 자주 하는 실수

| 코드 | 결과 | 조치 |
|---|---|---|
| `.then(x => { getOrders(x) })` | 다음 콜백이 `undefined`를 받는다 | `return`을 쓴다 |
| 독립된 요청 2개에 `await`를 차례로 쓴다 | 두 요청의 시간이 더해진다 | `Promise.all`을 쓴다 |
| `items.forEach(async i => …)` | `forEach`가 기다리지 않는다 | `for...of` + `await` 또는 `Promise.all(map)` |
| `catch`가 없다 | unhandled rejection | 체인 끝에 `catch`, async 함수에는 `try/catch` |
| `fetch`가 404·500을 받는다 | Promise는 fulfilled다 | `res.ok`를 확인하고 throw한다 |
| `useEffect(async () => …)` | effect가 cleanup 대신 Promise를 반환한다 | effect 안에 async 함수를 선언하고 호출한다 |

# Examples

```js
// 같은 작업: 콜백 → Promise → async/await
getUser(1)
  .then(user => getOrders(user.id))
  .then(orders => render(orders))
  .catch(handle);

async function load() {
  try {
    const user = await getUser(1);
    const orders = await getOrders(user.id);
    render(orders);
  } catch (err) {
    handle(err);
  }
}
```

# Questions

- 2026-11-19: "Promise는 async await 대신 비동기 콜백 방식을 편하게 해준다고 했어. 아마 async에 대한 작업을 Promise가 Wrapper로 덮어써서 결과, data를 가지고 이를 순차 전달하는 형태일 것 같은데 맞으려나?" (요약)

# Related

- [Promise와 async/await 페이지](/pages/js-promise-async-await.html)에서 then 체인과 이벤트 루프 애니메이션, 예측 문제를 다룬다.
- [JavaScript 이벤트 루프와 마이크로태스크](/js-event-loop.md)는 then 콜백이 언제 실행되는지 설명한다.

[^mdn-promise]: MDN — Promise
[^mdn-async]: MDN — async function
