---
okf_version: "0.2"
---

# Meta

* [지식 저장소 작성 지침](/README.md) - 이 저장소에 질문과 배운 것을 OKF v0.2 형식으로 기록하는 규칙.
* [지식 기록 파이프라인](/kb-record-pipeline.md) - Claude Code에서 "기록해줘"로 질문을 윤문해 이 저장소에 PR로 남기고 자동 머지하는 절차와 구성.

# DevOps

* [Kubernetes NodePort Service의 요청 흐름](/k8s-service-nodeport.md) - NodePort Service가 모든 노드에 같은 포트를 열어 외부 요청을 Pod로 보내는 흐름과, 다른 노드의 Pod로 갈 때 생기는 hop·SNAT, externalTrafficPolicy의 차이.
* [Linux ps aux 옵션과 BSD·System V 옵션 방식](/linux-ps-command-options.md) - ps aux의 a·u·x가 각각 뜻하는 것과 제어 터미널이 없는 데몬을 x로 보는 이유, ps -ef와의 차이, Unix가 BSD와 System V로 갈라져 옵션 방식이 달라진 역사, Linux ps가 세 가지 방식을 모두 받는 이유와 macOS 명령어가 BSD 판인 점.
* [Linux pivot_root와 컨테이너 루트 파일시스템](/linux-pivot-root.md) - pivot_root가 mount namespace의 루트 마운트를 new_root로 교체하고 이전 루트 마운트를 put_old로 옮기는 원리와, 컨테이너가 호스트 파일에 닿지 않게 만드는 호출 순서, chroot와의 차이.
* [Linux tar 아카이브와 압축](/linux-tar-archive.md) - tar가 테이프 백업용으로 생긴 이유, 묶기(tar)와 압축(gzip·xz)이 나뉜 까닭과 압축하지 않는 경우, zip과의 차이, cvf·xvf 옵션 글자의 뜻.
* [Linux 터미널·셸과 CLI를 쓰는 이유](/linux-terminal-shell-cli.md) - 터미널(에뮬레이터)과 셸(bash·zsh)의 차이, Linux에서 GUI보다 CLI를 쓰는 이유, 명령의 재사용·자동화 도구, 옵션(cp -r, grep -A·-B) 읽는 법과 touch, 먼저 익힐 기본 명령어.
* [Linux 명령어와 커널 - 사용자 공간 프로그램과 시스템 콜](/linux-userspace-command-syscall.md) - taskset·sar 같은 명령어가 커널이 아니라 별도 패키지의 사용자 공간 프로그램이라는 점과, 명령어 프로세스가 시스템 콜로 커널에 직접 요청하는 흐름, sar의 뜻.

# Backend

* [ClickHouse 동작 원리와 MergeTree](/clickhouse-mergetree.md) - ClickHouse가 컬럼마다 압축 저장하고, MergeTree의 파트 병합과 희소 인덱스로 읽을 범위를 줄인 뒤 벡터화·병렬 실행으로 집계하는 원리와 약점.
* [행 지향·열 지향·wide-column 저장 방식](/db-row-vs-column-storage.md) - MySQL(행 지향), ClickHouse(열 지향), Cassandra(wide-column)가 같은 데이터를 디스크에 어떻게 놓고 쿼리마다 무엇을 읽는지, 그리고 그렇게 처리할 수 있는 이유.
* [MySQL 보조 인덱스와 Cassandra 파티션 키](/db-secondary-index-vs-partition-key.md) - MySQL 보조 인덱스·클러스터드 PK와 Cassandra 파티션 키가 같은 키로 행을 찾을 때 디스크에서 하는 일과, 분산·쓰기·조회 패턴에서 생기는 차이.
* [MySQL 스키마 샤딩과 파티셔닝](/mysql-schema-sharding-vs-partitioning.md) - 같은 서버 안에서 스키마로 나누는 이유가 물리 서버 이동을 위한 논리 샤드라는 점과, 파티셔닝·직접 해시 샤딩과의 차이와 선택 기준.
* [Netty EventLoop와 채널](/netty-eventloop-channel.md) - Netty가 EventLoopGroup 1개 안의 EventLoop N개에 채널(TCP 연결)을 묶어 처리하는 구조, 채널의 수명, Reactor Netty의 LoopResources 기본값과 그룹을 1개만 두는 이유.
* [Tomcat NIO와 Netty의 스레드 모델](/tomcat-nio-vs-netty-threading.md) - keep-alive 연결이 Tomcat NIO에서는 Poller에, Netty에서는 EventLoop 스레드에 묶이는 차이와, 블로킹·ThreadLocal에 주는 영향.

# Frontend

* [JavaScript 이벤트 루프와 마이크로태스크](/js-event-loop.md) - 콜 스택·마이크로태스크 큐·태스크 큐의 실행 순서와 Node의 nextTick 큐·단계(phase), 그리고 process.nextTick이 동기가 아닌 이유.
* [JavaScript Promise와 async/await](/js-promise-async-await.md) - Promise가 비동기 작업의 결과 값을 담아 then 체인으로 전달하는 방식과, async/await가 Promise 위의 문법이라는 점, 흔한 실수.

# General

* [OKF 지식 번들과 Concept](/okf-knowledge-bundle.md) - Google Cloud의 Open Knowledge Format(OKF) v0.2가 지식을 번들과 Concept 단위로 나누고 출처·신뢰·수명을 적는 방식.
