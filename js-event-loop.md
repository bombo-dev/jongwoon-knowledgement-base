---
type: Concept
title: JavaScript 이벤트 루프와 마이크로태스크
description: 콜 스택·마이크로태스크 큐·태스크 큐의 실행 순서와 Node의 nextTick 큐·단계(phase), 그리고 process.nextTick이 동기가 아닌 이유.
tags: [frontend, javascript, nodejs, event-loop]
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-11-18T16:04:41Z }
sources:
  - id: mdn-microtask
    resource: https://developer.mozilla.org/en-US/docs/Web/API/HTML_DOM_API/Microtask_guide
    title: MDN — Using microtasks in JavaScript with queueMicrotask()
  - id: node-event-loop
    resource: https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick
    title: Node.js — The Node.js Event Loop
  - id: node-nexttick
    resource: https://nodejs.org/en/learn/asynchronous-work/understanding-processnexttick
    title: Node.js — Understanding process.nextTick()
---

# Summary

이벤트 루프는 콜 스택이 비면 마이크로태스크 큐를 끝까지 비우고, 그다음 태스크 큐에서 콜백 하나를 꺼내 실행하는 일을 반복한다. 그래서 then 콜백은 `setTimeout(cb, 0)`보다 먼저 실행된다. Node는 마이크로태스크보다 앞서는 nextTick 큐를 따로 두고, 태스크 큐를 단계(phase)별로 나눈다.

# Details

## 이벤트 루프의 4단계

1. 콜 스택이 빌 때까지 동기 코드를 실행한다.
2. 마이크로태스크 큐가 빌 때까지 콜백을 모두 실행한다. 실행 중에 새로 들어온 콜백도 이 단계에서 실행한다.[^mdn-microtask]
3. 태스크 큐에서 콜백 1개를 꺼내 실행한다.
4. 2단계로 돌아간다.

## 처음 틀린 지점

```js
console.log('A');
setTimeout(() => console.log('B'), 0);
Promise.resolve().then(() => console.log('C'));
new Promise(resolve => { console.log('D'); resolve(); });
console.log('E');
// A D E C B
```

- `setTimeout(cb, 0)`의 0은 "바로 실행"이 아니다. 타이머가 0ms 뒤에 cb를 태스크 큐에 넣는다. 태스크 큐는 우선순위가 가장 낮다.
- `Promise.resolve()`는 이미 fulfilled인 Promise를 만들기만 한다. 큐에 넣는 것은 `.then()`이다. 이미 fulfilled인 Promise에 `then`을 걸면, 콜백이 바로 마이크로태스크 큐에 들어간다. 그 자리에서 실행되지는 않는다.
- `new Promise`의 executor는 동기 코드라서 D가 E보다 먼저 나온다.

## Node에서 작업이 들어가는 곳

| 코드 | 들어가는 곳 | 실행 순서 |
|---|---|---|
| 동기 코드, `new Promise` executor, async 함수의 첫 `await` 앞 | 콜 스택 | 0 |
| `process.nextTick(cb)` | nextTick 큐 (Node 전용) | 1 |
| `then`·`catch`·`finally`, `await` 다음 코드, `queueMicrotask` | 마이크로태스크 큐 | 2 |
| `setTimeout`, `setInterval` | 태스크 큐 (timers 단계) | 3 |
| 파일·네트워크 I/O 콜백 | 태스크 큐 (poll 단계) | 3 |
| `setImmediate` | 태스크 큐 (check 단계) | 3 |

- Node는 libuv가 단계별로 태스크를 실행하고, 각 콜백 사이에 nextTick 큐와 마이크로태스크 큐를 비운다.[^node-event-loop]
- 메인 모듈에서 `setTimeout(cb, 0)`과 `setImmediate`의 순서는 정해지지 않는다. I/O 콜백 안에서는 `setImmediate`가 먼저다.
- 마이크로태스크가 계속 새 마이크로태스크를 만들면, 태스크 큐(타이머, I/O)가 실행되지 않는다.

## process.nextTick은 동기가 아니다

- `process.nextTick(cb)`는 cb를 nextTick 큐에 넣고 바로 반환한다. 콜 스택이 비면 Promise 콜백보다 먼저 실행된다.[^node-nexttick]
- 이름이 헷갈린다. `nextTick`이 가장 빠르고, `setImmediate`는 check 단계에서 실행되어 더 늦다.
- 라이브러리가 생성자 안의 `emit`을 미룰 때 쓴다. 호출한 코드가 listener를 등록할 시간을 얻는다.
- 애플리케이션 코드에서는 `queueMicrotask`나 Promise를 쓴다. 브라우저와 Node가 같게 동작한다.
- nextTick 안에서 nextTick을 계속 부르면, 마이크로태스크와 I/O가 실행되지 않는다.

# Examples

```js
// Node: 1 6 8 5 3 7 2 4
console.log(1);
setTimeout(() => console.log(2));
Promise.resolve().then(() => {
  console.log(3);
  setTimeout(() => console.log(4));
});
process.nextTick(() => console.log(5));
(async () => {
  console.log(6);   // 첫 await 앞은 동기
  await null;
  console.log(7);   // 마이크로태스크
})();
console.log(8);
```

# Questions

- 2026-11-19: "process.nextTick이 무엇을 하는건지 몰라 이거 동기아냐?"
- 2026-11-19: "1 8 5 6 3 7 2 5 인가?"
- 2026-11-19: "오, 이거 틀렸는데요. 먼저 setTimeout이 왜 나중에 출력되었는가. Promise.resolve() 는 무엇을 하는건가. 입니다. node는 이벤트 루프 구조로 이해하고 있는데요. 이때, 어떤 작업을 어디에 보내고 어떤 작업을 우선 처리하는가에 대한 이해도가 중요한 것 같네요"

# Related

- [Promise와 async/await](/js-promise-async-await.md)는 이 문서가 설명하는 큐에 콜백을 넣는 쪽이다.
- [Promise와 async/await 페이지](/pages/js-promise-async-await.html)는 콜 스택과 큐 사이를 콜백이 이동하는 애니메이션이다.
- [Netty EventLoop와 채널](/netty-eventloop-channel.md)은 같은 이벤트 루프 구조를 스레드 N개로 돌리는 서버다.

[^mdn-microtask]: MDN: Using microtasks in JavaScript with queueMicrotask()
[^node-event-loop]: Node.js: The Node.js Event Loop
[^node-nexttick]: Node.js: Understanding process.nextTick()
