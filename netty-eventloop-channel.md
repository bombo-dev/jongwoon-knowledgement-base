---
type: Concept
title: Netty EventLoop와 채널
description: Netty가 EventLoopGroup 1개 안의 EventLoop N개에 채널(TCP 연결)을 묶어 처리하는 구조, 채널의 수명, Reactor Netty의 LoopResources 기본값과 그룹을 1개만 두는 이유.
tags: [backend, netty, reactor-netty, webflux, event-loop]
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-11-18T16:04:41Z }
resource: /pages/netty-eventloop-channel.html
sources:
  - id: netty-docs
    resource: https://netty.io/wiki/user-guide-for-4.x.html
    title: Netty — User guide for 4.x
  - id: reactor-netty
    resource: https://projectreactor.io/docs/netty/release/reference/
    title: Reactor Netty Reference Guide
---

# Summary

Netty는 EventLoopGroup 1개 안에 EventLoop N개를 두고, 각 EventLoop가 자기 스레드에서 Node의 이벤트 루프처럼 돈다. 채널(TCP 연결 1개)은 생길 때 EventLoop 1개에 round-robin으로 등록되고, 연결이 끊길 때까지 그 EventLoop에서만 처리된다. Spring WebFlux가 쓰는 Reactor Netty는 기본값으로 EventLoopGroup 1개를 서버 accept, 요청 처리, WebClient가 함께 쓴다.

# Details

## 루프 1개 + worker 여러 개가 아니다

- EventLoopGroup이 N개가 아니라, EventLoopGroup 1개 안에 EventLoop가 N개다.
- 각 EventLoop는 자기 스레드와 자기 Selector(epoll, kqueue)를 가진 완전한 이벤트 루프다.
- "루프 1개 + worker 스레드 여러 개"는 Tomcat NIO의 구조다. [Tomcat과 Netty 비교](/tomcat-nio-vs-netty-threading.md)를 본다.

| 질문 | 답 | 제한하는 값 |
|---|---|---|
| 동시에 열 수 있는 채널 수 | 수만 개 | 메모리, 파일 디스크립터 |
| 한 순간에 실행 중인 handler 수 | 최대 N개 | EventLoop 수 (= 스레드 수) |

EventLoop 1개는 한 번에 채널 1개만 처리하고, 채널 수천 개를 번갈아 처리한다.

## 채널 규칙

| 규칙 | 결과 |
|---|---|
| 채널 1개는 EventLoop 1개에 묶이고 바뀌지 않는다 | 같은 채널의 이벤트는 같은 스레드에서 순서대로 처리된다. 채널 상태에 락이 필요 없다. |
| EventLoop 1개는 채널 여러 개를 맡는다 | handler 하나가 블로킹하면 같은 EventLoop의 다른 채널도 멈춘다. 다른 EventLoop는 정상이다. |
| 다른 스레드에서 `writeAndFlush()`를 부르면 | Netty가 쓰기 작업을 그 채널의 EventLoop 작업 큐에 넣는다. |
| `@Sharable` handler는 여러 pipeline에 들어간다 | 여러 EventLoop 스레드가 동시에 호출한다. 필드를 thread-safe하게 만든다. |

## 채널의 수명 = TCP 연결의 수명

```
TCP 연결 수립        → channelRegistered → channelActive
요청 1, 2, 3 (keep-alive) → channelRead ...   ← 같은 채널, 같은 EventLoop
TCP 연결 종료        → channelInactive → channelUnregistered
```

- 요청이 끝나도 채널은 끝나지 않는다. 클라이언트가 닫거나, 서버가 `Connection: close`·idle timeout으로 닫거나, 로드밸런서의 idle timeout이 지나면 끝난다.
- WebSocket upgrade는 같은 채널에서 pipeline의 handler만 바꾼다. 채널과 EventLoop는 그대로다.
- HTTP/2는 stream마다 자식 채널이 생기지만, 모두 부모 채널의 EventLoop에서 실행된다. 클라이언트 1개의 요청을 EventLoop 1개가 처리한다.
- 그래서 부하 분산은 요청 단위가 아니라 연결 단위다. 커넥션 풀이나 로드밸런서가 연결 몇 개만 유지하면, EventLoop도 몇 개만 일한다. `server.netty.max-keep-alive-requests`로 연결을 주기적으로 끊으면 round-robin이 다시 일어난다.

## Netty와 Node의 차이

| 항목 | Node | Netty |
|---|---|---|
| 스레드 | JS 스레드 1개 | EventLoop N개 (기본: 코어 수 × 2)[^netty-docs] |
| 블로킹의 영향 | 서버 전체가 멈춘다 | 그 EventLoop의 채널만 멈춘다 |
| 우선순위 큐 | nextTick → 마이크로태스크 → 태스크 | 마이크로태스크 개념이 없다. task 큐와 스케줄 큐 |
| 처리 흐름 | 콜백, emitter, stream | `ChannelPipeline`의 handler |
| 이미 완료된 Promise에 콜백 등록 | 항상 나중에 실행 | EventLoop 스레드 안이면 바로 실행될 수 있다 |

## Reactor Netty: 그룹 1개, worker 수만 정한다

- Reactor Netty는 Netty와 다른 구현이 아니다. Netty의 EventLoop, 채널, pipeline을 그대로 쓰고, `LoopResources`가 그룹의 개수와 크기를 정한다.[^reactor-netty]
- Spring 코드는 `EventLoopGroup`을 만들지 않고 `LoopResources`에 worker 수를 넘긴다. `LoopResources`가 내부에서 `ServerBootstrap.group(...)`을 부른다.
- select(boss) 개수의 기본값은 `-1`이다. boss 그룹을 따로 만들지 않고, worker EventLoop 1개가 accept도 처리한다.
- worker 수 기본값은 CPU 코어 수(최소 4)다. 스레드 이름은 `reactor-http-nio-N`이다.
- HttpServer와 HttpClient(WebClient)가 같은 `LoopResources`를 공유한다. 클라이언트는 colocate해서, EventLoop 스레드에서 호출하면 새 연결을 그 EventLoop에 등록한다. 서버 handler에서 블로킹하면 그 EventLoop의 WebClient 연결도 멈춘다.

## 왜 그룹을 1개만 두는가

| 이유 | 설명 |
|---|---|
| boss 전용 스레드는 대부분 쉰다 | accept는 연결이 생길 때 1번만 일어난다. 포트가 1개면 boss 스레드 1개만 일한다. |
| 코어 수를 넘는 EventLoop 스레드는 손해다 | EventLoop는 대기하지 않고 코어를 계속 쓴다. 코어보다 많으면 컨텍스트 스위칭과 캐시 미스만 늘어난다. |
| 서버와 WebClient가 같은 그룹이면 스레드 이동이 없다 | 요청 수신 → 외부 호출 → 응답이 EventLoop 1개 안에서 끝난다. |

그룹 1개는 효율을 얻고 격리를 포기한다. 짧은 연결이 폭주하면 select 전용 EventLoop를 두고, 느린 외부 API를 많이 부르면 WebClient에 별도 `LoopResources`를 준다. 블로킹 코드는 EventLoop를 늘려서 풀지 않고 `boundedElastic`이나 `Dispatchers.IO`로 보낸다.

# Examples

```kotlin
// Netty를 직접 쓸 때: boss와 worker
val bossGroup = NioEventLoopGroup(1)
val workerGroup = NioEventLoopGroup()   // 기본: CPU 코어 수 × 2
ServerBootstrap().group(bossGroup, workerGroup)
    .channel(NioServerSocketChannel::class.java)
    .childHandler(object : ChannelInitializer<SocketChannel>() {
        override fun initChannel(ch: SocketChannel) {
            ch.pipeline().addLast(HttpServerCodec(), OrderHandler())
        }
    })
    .bind(8080).sync()

// Spring WebFlux: worker 수만 정한다
@Bean
fun nettyCustomizer() = NettyServerCustomizer { server ->
    server.runOn(LoopResources.create("http", 8, true))   // select 1개를 따로 두려면 ("http", 1, 8, true)
}
```

```bash
# 연결 1개 재사용: 같은 reactor-http-nio-N이 나온다
curl -s localhost:8080/thread localhost:8080/thread localhost:8080/thread
# 연결 3개: 번호가 차례로 바뀐다
for i in 1 2 3; do curl -s localhost:8080/thread; done
```

# Questions

- 2026-11-19: "마지막으로, 왜 EventLoopGroup을 한 개만 둔거에요? 여러가지 사용하지 않고?"
- 2026-11-19: "그럼 결국 Netty가 아닌 ReactorNetty는 EventLoopGroup1개에 EventLoop가 N개인 구조이고 EventLoopGroup의 EventLoop 여러개에 channeling 되는건가요?"
- 2026-11-19: "이때, 채널이 종료된다는 것은 요청이 들어오면 keep-alive로 연결을 유지하고, tcp 커넥션이 끊으면 그때 채널이 종료된다는 것인가요? 채널을 웹소켓처럼 연결하고 있는 것처럼 보이네요."
- 2026-11-19: "근데, 실제로 스프링에서 Netty Server를 킬 떄 Group 지정이 아닌 worker를 등록하는 것으로 보였는데요."
- 2026-11-19: "가장 큰 차이는 채널이라고 하셨는데 그 부분도 집중해서 보면 좋겠어요. EventLoopGroup이 N개 군요. 그럼 요청이 들어올 때 병렬로 N개의 요청이 들어올 수 있는거에요? 루프는 하나이고 worker가 여러 개 인게 아니라요?" (요약)
- 2026-11-19: "다음으로 네티로 갑니다. 네티와 차이점은 뭔가요? 동일한 구조를 가지고 있나요?"

# Related

- [Netty EventLoop와 채널 페이지](/pages/netty-eventloop-channel.html)에서 채널이 EventLoop에 등록되고 블로킹되는 애니메이션과 확인 문제 8개를 볼 수 있다.
- [JavaScript 이벤트 루프와 마이크로태스크](/js-event-loop.md)에서 EventLoop 1개의 동작 원리를 본다.
- [Tomcat NIO와 Netty의 스레드 모델](/tomcat-nio-vs-netty-threading.md)에서 루프 1개 + worker 스레드 구조와 비교한다.

[^netty-docs]: Netty — User guide for 4.x
[^reactor-netty]: Reactor Netty Reference Guide
