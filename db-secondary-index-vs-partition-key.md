---
type: Comparison
title: MySQL 보조 인덱스와 Cassandra 파티션 키
description: MySQL 보조 인덱스·클러스터드 PK와 Cassandra 파티션 키가 같은 키로 행을 찾을 때 디스크에서 하는 일과, 분산·쓰기·조회 패턴에서 생기는 차이.
tags: [backend, database, mysql, cassandra]
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-11-17T14:47:54Z }
sources:
  - id: innodb-index
    resource: https://dev.mysql.com/doc/refman/8.0/en/innodb-index-types.html
    title: MySQL Reference Manual — Clustered and Secondary Indexes
  - id: cassandra-modeling
    resource: https://cassandra.apache.org/doc/latest/cassandra/developing/data-modeling/intro.html
    title: Apache Cassandra Docs — Data Modeling
  - id: artifact
    resource: https://claude.ai/artifact/Gr5Qs2UyUqZ9PCLJtXYx7N
    title: 행 지향과 열 지향 저장 (claude.ai artifact)
---

# Summary

MySQL 보조 인덱스는 흩어진 행의 위치를 적어 둔 목록이라, 찾은 뒤에 행마다 클러스터드 인덱스를 다시 탐색한다.[^innodb-index] Cassandra 파티션 키는 데이터가 놓일 자리 자체를 정해서, 같은 키의 행이 처음부터 한 노드의 한곳에 모여 있다.[^cassandra-modeling] 서버 한 대 안의 읽기만 보면 파티션 키는 MySQL에서 클러스터드 PK 앞부분을 그 컬럼으로 잡은 것과 비슷하고, 차이는 해시 기반 분산과 LSM 쓰기에서 나온다.

# Details

## `WHERE user_id = 'u7'`를 읽는 방법

| 방식 | 읽는 과정 | 찾아가는 위치 |
|---|---|---|
| MySQL 보조 인덱스 `INDEX (user_id)` | `idx_user`에서 PK 1, 3, 6을 얻고, PK마다 클러스터드 인덱스를 다시 탐색한다. 행이 여러 페이지에 흩어져 랜덤 I/O가 된다. | 인덱스 1 + PK 탐색 3 |
| MySQL 클러스터드 PK `(user_id, order_id)` | B+Tree로 u7의 첫 행을 한 번 찾고, 연속으로 붙은 행을 리프 페이지를 따라 읽는다. | 1 |
| Cassandra `PRIMARY KEY ((user_id), order_id)` | `hash('u7')`로 담당 노드를 계산하고, 그 노드에서 u7 파티션을 order_id 순으로 읽는다. SSTable 여러 개에 나뉘어 있으면 읽을 때 합친다. | 노드 1 |

보조 인덱스에 필요한 컬럼이 모두 들어 있으면(커버링 인덱스), MySQL도 클러스터드 인덱스로 돌아가지 않고 인덱스만 읽는다.

## 클러스터드 PK와 파티션 키의 차이

| 항목 | MySQL 클러스터드 PK (B+Tree) | Cassandra 파티션 키 |
|---|---|---|
| 위치를 찾는 방법 | B+Tree 탐색. 범위 조건, 앞부분만 쓰는 조회, 정렬을 지원한다. | 키를 해시한다. 파티션 키는 `=` 조건만 된다. 범위 조회는 파티션 안의 클러스터링 키로만 한다. |
| 서버 여러 대로 분산 | 엔진에 없다. 샤딩은 애플리케이션이나 Vitess 같은 도구가 맡는다. | 해시 값으로 어느 노드에 둘지까지 정한다. |
| 쓰기 | 페이지를 제자리에서 고친다(랜덤 I/O, 페이지 분할). 보조 인덱스가 늘수록 쓰기 비용도 는다. | commit log 덧붙이기 + memtable(LSM). 순차 쓰기라 빠르다. |
| 읽기 | 행 1개는 한곳에만 있다. | 같은 파티션이 memtable과 SSTable 여러 개에 나뉠 수 있다. compaction 전에는 읽는 비용이 는다. bloom filter가 일부 줄인다. |
| 새 조회 패턴 | 인덱스를 나중에 추가한다. | 조회 패턴마다 테이블을 따로 만들고 데이터를 중복 저장한다. 보조 인덱스는 노드마다 따로 있어 조회 1번이 모든 노드에 퍼진다. |
| 주의점 | 인덱스가 많으면 쓰기가 느려진다. | 파티션이 너무 커지거나(large partition) 요청이 한 파티션에 몰리면(hot partition) 문제가 된다. |

# Questions

- 2026-11-17: "근데 행지향에서 인덱스 건거랑 카산드라에 파티션한거랑 차이가 있어요?" (후속: "네. 추가해주세요." — 비교 패널을 페이지에 추가)

# Related

- [행 지향·열 지향·wide-column 저장 방식](/db-row-vs-column-storage.md) — 이 질문이 나온 바탕 문서
- [인덱스와 파티션 비교 패널](/pages/db-row-vs-column-storage.html) — 페이지의 "인덱스와 파티션은 무엇이 다른가" 절에서 세 방식을 셀 단위로 보여 준다

[^innodb-index]: MySQL Reference Manual — Clustered and Secondary Indexes
[^cassandra-modeling]: Apache Cassandra Docs — Data Modeling
