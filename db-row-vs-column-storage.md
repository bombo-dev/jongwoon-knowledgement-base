---
type: Comparison
title: 행 지향·열 지향·wide-column 저장 방식
description: MySQL(행 지향), ClickHouse(열 지향), Cassandra(wide-column)가 같은 데이터를 디스크에 어떻게 놓고 쿼리마다 무엇을 읽는지, 그리고 그렇게 처리할 수 있는 이유.
tags: [backend, database, mysql, clickhouse, cassandra]
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-11-17T14:47:54Z }
resource: /pages/db-row-vs-column-storage.html
sources:
  - id: ch-columnar
    resource: https://clickhouse.com/docs/faq/general/columnar-database
    title: ClickHouse Docs — What is a columnar database?
  - id: cassandra-storage
    resource: https://cassandra.apache.org/doc/latest/cassandra/architecture/storage-engine.html
    title: Apache Cassandra Docs — Storage Engine
  - id: innodb-index
    resource: https://dev.mysql.com/doc/refman/8.0/en/innodb-index-types.html
    title: MySQL Reference Manual — Clustered and Secondary Indexes
  - id: artifact
    resource: https://claude.ai/artifact/Gr5Qs2UyUqZ9PCLJtXYx7N
    title: 행 지향과 열 지향 저장 (claude.ai artifact)
---

# Summary

"열 지향"이라는 말은 두 가지를 가리켜서 헷갈린다. ClickHouse·Parquet 같은 열 지향(column store)은 컬럼 하나의 모든 행을 붙여 저장하지만, Cassandra·HBase 같은 NoSQL은 wide-column(컬럼 패밀리) 저장소로 파티션 키 하나의 모든 행을 붙여 저장하므로 오히려 행 지향에 가깝다.[^ch-columnar][^cassandra-storage] 어떤 쿼리가 빠른지는 "디스크에 무엇이 붙어 있느냐"로 정해진다.

# Details

## 세 가지 저장 방식

| 분류 | 대표 | 디스크에 붙어 있는 단위 | 주 용도 |
|---|---|---|---|
| 행 지향 (row store) | MySQL InnoDB, PostgreSQL | 행 1개의 모든 컬럼 | OLTP: 단건 조회, 수정, 트랜잭션 |
| 열 지향 (column store) | ClickHouse, Parquet, BigQuery, Redshift | 컬럼 1개의 모든 행 | OLAP: 대량 집계 |
| wide-column (NoSQL) | Cassandra, HBase, ScyllaDB | 파티션 키 1개의 모든 행 | 키로 찾는 대량 쓰기·조회 |

HBase는 column family마다 파일(HFile)을 따로 둔다. family 단위로는 열을 나누지만 family 안에서는 row key 순으로 셀을 저장하므로, ClickHouse처럼 컬럼 하나를 통째로 이어 저장하는 방식과는 다르다.

## 디스크 배치

- InnoDB는 PK 순서로 16KB 페이지(B+Tree 리프)에 행을 통째로 저장한다(클러스터드 인덱스).[^innodb-index]
- ClickHouse는 파트 안에 컬럼마다 파일 하나(`order_id.bin`, `amount.bin` …)를 둔다.
- Cassandra는 `PRIMARY KEY ((user_id), order_id)`에서 user_id를 파티션 키로 쓴다. 파티션 안의 행은 order_id(클러스터링 키) 순으로 SSTable에 붙어 있다.

## 쿼리별로 읽는 양 (예시 6행 × 5컬럼)

| 쿼리 | 행 지향 | 열 지향 | wide-column |
|---|---|---|---|
| `WHERE order_id = 3` | 페이지 1개만 읽는다. 행의 값 5개가 한곳에 있다. | 파일 5개를 따로 찾아간다. granule 단위로 읽어 다른 행도 읽는다. | 파티션 키가 있어야 한다(`user_id = 'u7' AND order_id = 3`). 해시로 파티션을 바로 찾는다. |
| `SELECT sum(amount)` | 모든 페이지의 모든 셀(30)을 읽는다. | `amount.bin` 하나(6셀)만 읽는다. | 전체 스캔. 큰 테이블에서는 Spark 같은 도구로 처리한다. |
| `WHERE user_id = 'u7'` | 보조 인덱스로 위치를 얻어도 행이 페이지마다 흩어져 있다. | user_id 파일에서 위치를 찾고 나머지 파일 4개에서 행을 다시 조립한다. | u7 파티션 하나를 한 번에 읽는다. |
| `INSERT` 1행 | 페이지 하나에 행을 통째로 넣고 redo log에 쓴다. | 파일 5개에 나눠 써야 해서 INSERT마다 새 파트를 만든다. | commit log에 덧붙이고 memtable에 넣으면 끝난다. |

## 왜 그렇게 처리할 수 있나

### 행 지향
- 한 행이 한 페이지에 붙어 있어 단건 조회는 페이지 1개면 끝난다.
- B+Tree가 PK로 페이지 위치를 몇 단계 만에 찾는다.
- 고칠 곳이 한 곳이라 제자리 갱신이 쉽고, redo/undo log와 MVCC로 트랜잭션을 보장하기 좋다.
- 대신 컬럼 하나만 필요해도 행 전체를 읽는다.

### 열 지향
- 쿼리에 나온 컬럼 파일만 읽는다.
- 같은 타입 값이 이어져 압축률이 높다. 정렬하면 같은 값이 연달아 놓여 RLE("값 × 반복 횟수")로 줄어든다. 예: `JP JP KR KR KR US` → `JP×2 KR×3 US×1`.
- 숫자 배열이 그대로 메모리에 올라와 SIMD로 여러 값을 한 번에 계산한다.
- 대신 행 하나를 쓰거나 고치려면 파일 여러 개를 건드려야 해서, 불변 파트에 배치로 쓰고 나중에 병합한다.

### wide-column
- 파티션 키를 해시해 담당 노드와 위치를 바로 계산한다.
- 파티션 안은 클러스터링 키 순이라 범위 조회가 빠르다.
- 쓰기는 commit log 덧붙이기 + memtable(LSM-Tree)이라 매우 빠르다.[^cassandra-storage]
- 대신 파티션 키 없는 조회와 집계는 전체 스캔이 되므로, 쿼리 모양에 맞춰 테이블을 먼저 설계한다.

## 무엇을 언제 쓰나

| 상황 | 맞는 저장 방식 |
|---|---|
| 주문 1건 조회, 수정, 결제 트랜잭션 | 행 지향 (MySQL, PostgreSQL) |
| 수억 행에서 일별 매출 합계, 대시보드 | 열 지향 (ClickHouse, BigQuery) |
| 사용자별 타임라인, IoT 센서 기록처럼 키가 정해진 대량 쓰기 | wide-column (Cassandra, HBase) |

# Questions

- 2026-11-17: "Mysql의 행지향과 nosql의 열지향의 저장과 읽기 방식 그리고 그렇게 처리할 수 있는 이유를 시각적으로 보여주세요. 늘 헷갈리는 부분입니다."

# Related

- [행 지향과 열 지향 저장 (인터랙티브 페이지)](/pages/db-row-vs-column-storage.html): 같은 6행을 세 엔진이 어떻게 놓는지, 쿼리마다 어떤 셀을 읽는지 버튼으로 바꿔 본다
- [ClickHouse 동작 원리와 MergeTree](/clickhouse-mergetree.md): 열 지향 저장의 대표 구현을 자세히 다룬 바탕 문서
- [MySQL 보조 인덱스와 Cassandra 파티션 키](/db-secondary-index-vs-partition-key.md): 이 문서에서 이어진 후속 질문

[^ch-columnar]: ClickHouse Docs: What is a columnar database?
[^cassandra-storage]: Apache Cassandra Docs: Storage Engine
[^innodb-index]: MySQL Reference Manual: Clustered and Secondary Indexes
