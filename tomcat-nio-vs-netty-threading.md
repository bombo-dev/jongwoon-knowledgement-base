---
type: Comparison
title: Tomcat NIO와 Netty의 스레드 모델
description: keep-alive 연결이 Tomcat NIO에서는 Poller에, Netty에서는 EventLoop 스레드에 묶이는 차이와, 블로킹·ThreadLocal에 주는 영향.
tags: [backend, tomcat, netty, spring, threading]
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-11-18T16:04:41Z }
sources:
  - id: tomcat-nio
    resource: https://tomcat.apache.org/tomcat-10.1-docs/config/http.html
    title: Apache Tomcat — The HTTP Connector
---

# Summary

Tomcat NIO는 Poller 1개가 유휴 연결을 감시하다가, 요청 데이터가 오면 비어 있는 worker 스레드에 넘기는 "루프 1개 + worker 스레드 여러 개" 구조다. Netty는 연결을 EventLoop 스레드 1개에 묶고, 그 스레드가 감지와 처리를 모두 한다. 그래서 MVC에서는 같은 keep-alive 연결의 요청도 다른 스레드가 처리할 수 있고, WebFlux에서는 항상 같은 스레드가 처리한다.

# Details

## Tomcat NIO에서 keep-alive 연결의 흐름

```
Acceptor 스레드   TCP 연결 accept → 소켓을 Poller에 등록
Poller            소켓을 감시 (스레드를 점유하지 않음)
  │ 요청 1 도착
worker 스레드 7   요청 1 처리 → 응답 → 스레드를 풀에 반환
  │ 소켓이 Poller로 돌아감 (keep-alive)
Poller            다시 감시
  │ 요청 2 도착
worker 스레드 3   요청 2 처리 ← 그때 비어 있는 스레드
```

연결은 worker 스레드가 아니라 Poller에 묶인다. 같은 연결의 다음 요청을 같은 스레드가 처리한다는 보장은 없다.[^tomcat-nio]

## 세 구조 비교

| 구조 | 연결이 묶이는 곳 | 요청을 처리하는 스레드 | 요청 사이 (유휴) |
|---|---|---|---|
| Tomcat BIO (8.5에서 제거) | worker 스레드 | 같은 스레드 | `read()`에서 대기하며 스레드를 점유 |
| Tomcat NIO | Poller | 요청마다 비어 있는 worker 스레드 | Poller가 감시, 스레드 점유 없음 |
| Netty | EventLoop 1개 | 항상 그 EventLoop 스레드 | 그 EventLoop의 Selector가 감시 |
| Node | 이벤트 루프 1개 | JS 스레드 1개 | 이벤트 루프가 감시 |

- BIO에서는 유휴 keep-alive 연결이 스레드를 붙잡았다. NIO는 유휴 연결을 Poller에 맡기고, 데이터가 왔을 때만 스레드를 빌려준다.
- Tomcat NIO와 Netty는 둘 다 Selector로 감시한다. Tomcat은 감지한 뒤 스레드를 바꾸고, Netty는 감지한 스레드가 직접 처리한다.

## 블로킹했을 때

| 서버 | handler가 5초 블로킹하면 |
|---|---|
| Node | 모든 연결이 멈춘다 |
| Tomcat | worker 스레드 1개만 점유된다. 이런 요청이 스레드 수(기본 200)를 넘으면 새 요청이 대기한다 |
| Netty | 그 EventLoop에 묶인 채널이 모두 멈춘다 |

Tomcat이 스레드를 200개나 두는 것은 스레드가 DB·I/O에서 블로킹하며 대기하기 때문이다. 대기 중인 스레드는 코어를 쓰지 않는다. Netty의 EventLoop는 대기하지 않으므로 코어 수가 상한이다.

## ThreadLocal

| 구조 | 요청 단위 저장소로 ThreadLocal | 이유 |
|---|---|---|
| Spring MVC | 쓸 수 있다 (요청이 끝나면 지운다) | 요청 1개가 처리되는 동안 스레드 1개를 혼자 쓴다. `SecurityContextHolder`, MDC가 이 방식이다 |
| Spring WebFlux | 쓸 수 없다. Reactor `Context`를 쓴다 | EventLoop 스레드 1개가 채널 수천 개의 요청을 번갈아 처리한다 |

# Examples

```bash
# 같은 연결로 3번 요청
curl -s localhost:8080/thread localhost:8080/thread localhost:8080/thread
# MVC:     http-nio-8080-exec-3, exec-7, exec-1 (바뀔 수 있다)
# WebFlux: reactor-http-nio-2가 계속 나온다
```

# Questions

- 2026-11-19: "어, 그러면 keep-alive로 channel을 유지하는데 mvc에서는 한 번의 응답이 끝나면 스레드를 반환하고 다른 스레드를 사용하잖아요. 톰캣 스레드 풀에서요. 이때도, 이전에 사용했던 스레드 풀에 채널이 연결되어있는거에요?"

# Related

- [Netty EventLoop와 채널](/netty-eventloop-channel.md) (Netty 쪽 구조와 채널 규칙)
- [Netty EventLoop와 채널 페이지](/pages/netty-eventloop-channel.html) (Tomcat과 Netty 구조 비교 그림)

[^tomcat-nio]: Apache Tomcat — The HTTP Connector
