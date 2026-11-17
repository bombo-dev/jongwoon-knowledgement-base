---
type: Concept
title: ClickHouse 동작 원리와 MergeTree
description: ClickHouse가 컬럼마다 압축 저장하고, MergeTree의 파트 병합과 희소 인덱스로 읽을 범위를 줄인 뒤 벡터화·병렬 실행으로 집계하는 원리와 약점.
tags: [backend, clickhouse, database, olap]
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-11-17T14:47:54Z }
resource: /pages/clickhouse-mergetree.html
sources:
  - id: ch-mergetree
    resource: https://clickhouse.com/docs/engines/table-engines/mergetree-family/mergetree
    title: ClickHouse Docs — MergeTree
  - id: ch-sparse
    resource: https://clickhouse.com/docs/guides/best-practices/sparse-primary-indexes
    title: ClickHouse Docs — A Practical Introduction to Primary Indexes
  - id: artifact
    resource: https://claude.ai/artifact/UmnSjLcsRmpuC8QESKJsg1
    title: ClickHouse 동작 원리 (claude.ai artifact)
---

# Summary

ClickHouse는 데이터를 컬럼마다 따로 압축해 저장하는 OLAP DB다. INSERT마다 정렬된 불변 파트를 만들고 백그라운드에서 병합하며(MergeTree), 8,192행 단위 granule마다 키 하나만 적은 희소 인덱스로 읽을 범위를 줄인다.[^ch-mergetree][^ch-sparse] 남은 데이터는 벡터화 실행과 멀티코어 병렬로 집계하는 대신, 잦은 수정·단건 조회·트랜잭션은 포기했다.

# Details

## OLAP 쿼리의 특징

- 쿼리 1개가 수억 행을 읽는다. OLTP는 보통 PK로 행 1개를 찾는다.
- 테이블에 컬럼이 많아도 쿼리는 몇 개만 읽는다.
- 데이터를 거의 수정하지 않고 계속 추가(append)한다.

ClickHouse의 설계는 이 세 가지에 맞춘 것이다.

## 컬럼 지향 저장

| 항목 | 행 지향 (MySQL InnoDB) | 열 지향 (ClickHouse) |
|---|---|---|
| 디스크 배치 | 행 1개의 모든 컬럼을 함께 저장 | 컬럼마다 파일(`*.bin`)을 따로 저장 |
| 컬럼 3개만 쓰는 쿼리 | 행 전체를 읽는다 | 컬럼 파일 3개만 읽는다 |
| 압축 | 타입이 섞여 압축률이 낮다 | 같은 타입의 비슷한 값이 이어져 압축률이 높다 |

컬럼이 100개인 테이블에서 3개만 읽으면 읽는 양이 약 1/30이 되고, 압축이 이를 다시 줄인다.

## MergeTree

- INSERT 1회마다 디스크에 불변 디렉터리(파트) 하나가 생긴다. 파트 안은 `ORDER BY`(정렬 키) 순으로 정렬되고 컬럼마다 파일로 나뉜다.
- 백그라운드에서 작은 파트를 merge sort로 합쳐 큰 파트로 만든다(병합). LSM-Tree와 비슷하다.
- 희소 인덱스는 정렬된 데이터를 8,192행(granule)씩 자르고 granule마다 첫 행의 키 값 하나만 기록한다. 10억 행이어도 항목이 약 12만 개라 메모리에 다 올라간다. 쿼리는 이 인덱스를 이진 탐색해 조건에 맞을 수 있는 granule만 읽는다.[^ch-sparse]
- 정렬 키는 자주 거르는 컬럼, 카디널리티가 낮은 컬럼을 앞에 둔다. 유일성을 보장하지 않는다.
- `PARTITION BY toYYYYMM(...)`이면 월마다 파트를 따로 관리한다. `DROP PARTITION`으로 즉시 지우고, 조건에 맞지 않는 파티션은 읽지 않는다.

한 행씩 자주 INSERT하면 파트가 병합보다 빨리 늘어 `Too many parts` 에러가 난다. 여러 행을 묶어 넣거나 `async_insert`를 켠다.

## 실행 엔진

- 벡터화 실행은 행 하나씩이 아니라 컬럼 값 수천 개를 담은 블록 단위로 연산해 SIMD와 CPU 캐시를 쓴다.
- 멀티코어 병렬은 granule 범위를 스레드에 나누고 스레드마다 부분 집계한 뒤 합친다.
- 쿼리 하나가 코어를 모두 쓸 수 있어서 동시 쿼리 수천 개를 처리하는 용도에는 맞지 않는다.

## 확장

| 구분 | 동작 |
|---|---|
| 복제 | `ReplicatedMergeTree`가 ClickHouse Keeper(ZooKeeper 대체)로 파트 목록을 맞추고 레플리카끼리 파트를 주고받는다. |
| 샤딩 | `Distributed` 테이블이 쿼리를 샤드로 보내고(scatter) 부분 결과를 모은다(gather). |
| ClickHouse Cloud | `SharedMergeTree`가 데이터를 S3에 두고 컴퓨팅만 늘린다. |

## 자주 쓰는 기능

| 기능 | 동작 | 주의 |
|---|---|---|
| Materialized View | INSERT가 들어올 때 집계해 다른 테이블에 쓴다. `SummingMergeTree`·`AggregatingMergeTree`와 함께 실시간 롤업 테이블을 만든다. | INSERT 이후 데이터만 집계한다. |
| ReplacingMergeTree | 병합할 때 정렬 키가 같은 행 중 하나만 남긴다. | 병합 전에는 중복이 보인다. 즉시 정확해야 하면 `FINAL`을 붙인다. |
| CollapsingMergeTree | 병합할 때 `sign`이 +1인 행과 −1인 행을 상쇄한다. | 병합 전에는 상쇄 전 행이 보인다. |
| Data Skipping Index | 정렬 키가 아닌 컬럼에 granule마다 min/max나 bloom filter를 적어 granule을 건너뛴다. | 정렬 키를 대신하지 않는다. |

## 약점

| 항목 | 동작 | 권장 |
|---|---|---|
| UPDATE / DELETE | `ALTER TABLE ... UPDATE`는 파트를 다시 쓰는 mutation이다. Lightweight DELETE도 비용이 작지 않다. | 자주 고치는 데이터는 OLTP DB에 둔다. |
| 트랜잭션 | 여러 문장을 묶는 ACID 트랜잭션을 기본으로 지원하지 않는다. | OLTP DB에 둔다. |
| 단건 조회 | 행 1개를 찾아도 granule 1개(8,192행)를 읽는다. | OLTP DB나 캐시를 쓴다. |
| JOIN | 기본 JOIN은 오른쪽 테이블을 메모리 해시 테이블로 올린다. | 비정규화한 넓은 테이블을 쓴다. |
| 높은 동시성 | 쿼리 하나가 코어를 많이 쓴다. | 사전 집계 테이블을 검토한다. |

일반적인 구성은 MySQL·PostgreSQL에 쓰고, Kafka나 CDC로 이벤트를 ClickHouse에 보낸 뒤 대시보드·로그·지표 분석만 ClickHouse가 맡는 형태다.

# Examples

```sql
CREATE TABLE events (
    event_time DateTime,
    country    LowCardinality(String),
    user_id    UInt64,
    duration   UInt32
) ENGINE = MergeTree
PARTITION BY toYYYYMM(event_time)
ORDER BY (country, event_time);

SELECT toDate(event_time) AS day, count(), avg(duration)
FROM events
WHERE event_time >= '2026-11-01' AND country = 'KR'
GROUP BY day;
```

# Questions

- 2026-11-17: "위 설명을 ste를 사용하고 html로 보기쉽게 정리해주세요."
- 2026-11-17: "ClickHouse는 무엇이고 어떻게 동작하나요? 저는 ClickHouse가 OLAP 인 것만 이해하고 있어요."

# Related

- [ClickHouse 동작 원리 (STE 페이지)](/pages/clickhouse-mergetree.html) (파트 병합과 희소 인덱스 탐색을 애니메이션으로 보여 주는 페이지)
- [행 지향·열 지향·wide-column 저장 방식](/db-row-vs-column-storage.md) (ClickHouse의 열 지향 저장을 MySQL·Cassandra와 셀 단위로 비교한 후속 문서)

[^ch-mergetree]: ClickHouse Docs — MergeTree
[^ch-sparse]: ClickHouse Docs — A Practical Introduction to Primary Indexes
