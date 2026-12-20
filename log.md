# Update Log

## 2026-12-20
* **Update**: [Linux ps aux 옵션과 BSD·System V 옵션 방식](/linux-ps-command-options.md) — "프로세스는 꼭 누군가가 제어해야하나요? …데몬 프로세스도 보여준다는 것이지요?"(요약) 제어 터미널과 x 옵션 절을 더했다.
* **Creation**: [Linux ps aux 옵션과 BSD·System V 옵션 방식](/linux-ps-command-options.md) — "ps aux 명령어에서 aux는 무엇을 의미하나요?" 외 후속 질문 1개(BSD 방식은 무엇인가).
* **Creation**: [Linux 명령어와 커널 - 사용자 공간 프로그램과 시스템 콜](/linux-userspace-command-syscall.md) — "OS는 taskset 명령어를 제공하는데 OS도 하나의 프로그램이어서 명령어를 제공하는 것이지요?" 외 후속 질문 3개(sar의 뜻, 커널에 누가 요청하나, tasklet→taskset 정정).

## 2026-12-17
* **Update**: [지식 저장소 작성 지침](/README.md) — 저장소를 GitHub Pages로 보는 뷰어(`viewer/`)와 배포 워크플로우를 더했다. 디렉터리 구조에 `viewer/`를 넣었다.

## 2026-12-15
* **Creation**: [Linux tar 아카이브와 압축](/linux-tar-archive.md) — "tar는 왜 탄생한 것이고, …zip을 하는 경우와 아닌 경우가 왜 존재해요?" 외 후속 질문 1개(cvf·xvf의 뜻).
* **Update**: [Linux 터미널·셸과 CLI를 쓰는 이유](/linux-terminal-shell-cli.md) — "grop에서 -A, -B는 어떤 말의 줄인말이야?" grep -A·-B·-C 절을 더했다.
* **Update**: [Linux 터미널·셸과 CLI를 쓰는 이유](/linux-terminal-shell-cli.md) — "cp -r 에서 -r은 어떤 명령어인가요?" 외 1개(touch). 옵션 읽는 법과 touch 절을 더했다.
* **Update**: [Linux 터미널·셸과 CLI를 쓰는 이유](/linux-terminal-shell-cli.md) — "줄여진 명령어들에 대한 풀네임을 추가합니다." 명령어 표에 풀네임·뜻 열을 더했다.
* **Creation**: [Linux 터미널·셸과 CLI를 쓰는 이유](/linux-terminal-shell-cli.md) — Linux 학습 메모("terminal은 운영체제와 상호작용하는 프로그램…")를 확인하고 다듬은 내용.

## 2026-12-11
* **Creation**: [Linux pivot_root와 컨테이너 루트 파일시스템](/linux-pivot-root.md) — "pivot root에 대해서 설명해주세요." STE 애니메이션 페이지를 `pages/linux-pivot-root.html`로 넣었다.

## 2026-11-29
* **Creation**: [MySQL 스키마 샤딩과 파티셔닝](/mysql-schema-sharding-vs-partitioning.md) — "같은 내용의 데이터를 다른 스키마로 나누는 건 이해가 안 돼요. 파티셔닝으로 충분히 해결되는 것 같아서요." canvas 시뮬레이션 페이지를 `pages/mysql-schema-sharding-vs-partitioning.html`로 넣었다.

## 2026-11-19
* **Creation**: [JavaScript Promise와 async/await](/js-promise-async-await.md) — "Promise가 Wrapper로 결과를 순차 전달하는 형태가 맞나?" STE 페이지를 `pages/js-promise-async-await.html`로 넣었다.
* **Creation**: [JavaScript 이벤트 루프와 마이크로태스크](/js-event-loop.md) — "setTimeout이 왜 나중에 출력되고 Promise.resolve()는 무엇을 하나?" 외 후속 질문 2개(Node 예측 문제, process.nextTick). 이벤트 루프 애니메이션은 위 페이지에 있다.
* **Creation**: [Netty EventLoop와 채널](/netty-eventloop-channel.md) — "네티는 Node와 같은 구조인가?" 외 후속 질문 5개(EventLoop N개와 worker, Spring의 worker 등록, 채널 수명, Reactor Netty 구조, 그룹 1개인 이유). STE 애니메이션 페이지를 `pages/netty-eventloop-channel.html`로 넣었다.
* **Creation**: [Tomcat NIO와 Netty의 스레드 모델](/tomcat-nio-vs-netty-threading.md) — "MVC에서 keep-alive 연결이 이전 스레드에 묶여 있나?" 비교 섹션은 Netty 페이지에 있다.

## 2026-11-17
* **Creation**: [ClickHouse 동작 원리와 MergeTree](/clickhouse-mergetree.md) — "ClickHouse는 무엇이고 어떻게 동작하나요?" 외 후속 질문 1개(STE로 HTML 정리). STE 애니메이션 페이지를 `pages/clickhouse-mergetree.html`로 넣었다.
* **Creation**: [행 지향·열 지향·wide-column 저장 방식](/db-row-vs-column-storage.md) — "Mysql의 행지향과 nosql의 열지향의 저장과 읽기 방식 그리고 그렇게 처리할 수 있는 이유를 시각적으로 보여주세요." 인터랙티브 페이지를 `pages/db-row-vs-column-storage.html`로 넣었다.
* **Creation**: [MySQL 보조 인덱스와 Cassandra 파티션 키](/db-secondary-index-vs-partition-key.md) — "행지향에서 인덱스 건거랑 카산드라에 파티션한거랑 차이가 있어요?" 비교 패널은 위 페이지에 추가했다.

## 2026-11-16
* **Creation**: [Kubernetes NodePort Service의 요청 흐름](/k8s-service-nodeport.md) — "K8s의 Service Object 중에서 nodeport에 대해서 설명해주세요" 외 후속 질문 2개(노드 선택 주체, 다른 노드 Pod로 가는 hop). STE100 애니메이션 페이지를 `pages/k8s-service-nodeport.html`로 넣었다.

## 2026-11-13
* **Creation**: [OKF 지식 번들과 Concept](/okf-knowledge-bundle.md) — "OKF 에서는 어떻게 처리하고 있나요?"
* **Creation**: [지식 기록 파이프라인](/kb-record-pipeline.md) — 기록·윤문 파이프라인 단계를 HTML로 정리해 달라는 요청. 계획 페이지를 `pages/kb-record-pipeline.html`로 넣었다.
* **Update**: `okf-check` 워크플로가 자동 머지 뒤 `kb/` 브랜치를 지우도록 했다. GITHUB_TOKEN 머지에는 저장소의 자동 삭제 설정이 동작하지 않는다.
* **Update**: [작성 지침](/README.md)에 HTML 산출물(`pages/`), 윤문(slop-rewrite·토스 문체), PR·자동 머지 규칙을 추가했다. 검사 스크립트 `scripts/okf_check.py`와 `okf-check` 워크플로를 만들었다.
* **Verification**: [작성 지침](/README.md) — 직접 읽고 확인, stable로 전환
* **Initialization**: 저장소를 만들고 [작성 지침](/README.md)을 정했다.
