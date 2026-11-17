---
okf_version: "0.2"
---

# Meta

* [지식 저장소 작성 지침](/README.md) - 이 저장소에 질문과 배운 것을 OKF v0.2 형식으로 기록하는 규칙.
* [지식 기록 파이프라인](/kb-record-pipeline.md) - Claude Code에서 "기록해줘"로 질문을 윤문해 이 저장소에 PR로 남기고 자동 머지하는 절차와 구성.

# DevOps

* [Kubernetes NodePort Service의 요청 흐름](/k8s-service-nodeport.md) - NodePort Service가 모든 노드에 같은 포트를 열어 외부 요청을 Pod로 보내는 흐름과, 다른 노드의 Pod로 갈 때 생기는 hop·SNAT, externalTrafficPolicy의 차이.

# Backend

* [ClickHouse 동작 원리와 MergeTree](/clickhouse-mergetree.md) - ClickHouse가 컬럼마다 압축 저장하고, MergeTree의 파트 병합과 희소 인덱스로 읽을 범위를 줄인 뒤 벡터화·병렬 실행으로 집계하는 원리와 약점.
* [행 지향·열 지향·wide-column 저장 방식](/db-row-vs-column-storage.md) - MySQL(행 지향), ClickHouse(열 지향), Cassandra(wide-column)가 같은 데이터를 디스크에 어떻게 놓고 쿼리마다 무엇을 읽는지, 그리고 그렇게 처리할 수 있는 이유.
* [MySQL 보조 인덱스와 Cassandra 파티션 키](/db-secondary-index-vs-partition-key.md) - MySQL 보조 인덱스·클러스터드 PK와 Cassandra 파티션 키가 같은 키로 행을 찾을 때 디스크에서 하는 일과, 분산·쓰기·조회 패턴에서 생기는 차이.

# Frontend

# General

* [OKF 지식 번들과 Concept](/okf-knowledge-bundle.md) - Google Cloud의 Open Knowledge Format(OKF) v0.2가 지식을 번들과 Concept 단위로 나누고 출처·신뢰·수명을 적는 방식.
