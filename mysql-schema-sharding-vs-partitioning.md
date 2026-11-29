---
type: Comparison
title: MySQL 스키마 샤딩과 파티셔닝
description: 같은 서버 안에서 스키마로 나누는 이유가 물리 서버 이동을 위한 논리 샤드라는 점과, 파티셔닝·직접 해시 샤딩과의 차이와 선택 기준.
tags: [backend, database, mysql, sharding, partitioning]
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-11-29T02:32:10Z }
resource: /pages/mysql-schema-sharding-vs-partitioning.html
sources:
  - id: pinterest-sharding
    resource: https://medium.com/pinterest-engineering/sharding-pinterest-how-we-scaled-our-mysql-fleet-3f341e96ca6f
    title: "Sharding Pinterest: How we scaled our MySQL fleet"
  - id: mysql-partition-keys
    resource: https://dev.mysql.com/doc/refman/8.0/en/partitioning-limitations-partitioning-keys-unique-keys.html
    title: MySQL Reference Manual — Partitioning Keys, Primary Keys, and Unique Keys
  - id: mysql-partition-limits
    resource: https://dev.mysql.com/doc/refman/8.0/en/partitioning-limitations.html
    title: MySQL Reference Manual — Restrictions and Limitations on Partitioning
---

# Summary

같은 MySQL 서버 안에서 스키마를 나누면 디스크, 버퍼 풀, CPU를 그대로 함께 쓰기 때문에 용량 문제는 풀리지 않는다. 그래도 스키마로 나누는 이유는 스키마가 나중에 다른 물리 서버로 통째로 옮길 수 있는 단위이기 때문이다. 파티션은 한 테이블의 일부라서 그 서버를 떠날 수 없다. 데이터가 앞으로도 서버 한 대에 들어간다면 파티셔닝으로 충분하고, 언젠가 넘칠 것 같다면 스키마 샤딩으로 미리 나눠 둔다.

# Details

## 세 방식 비교

| 방식 | 나누는 위치 | 라우팅 주체 | 용량 한계 |
|---|---|---|---|
| 파티셔닝 | 한 테이블 안 (같은 서버) | MySQL 엔진 | 서버 1대 |
| 스키마 샤딩 (논리 샤드) | 여러 스키마 (처음엔 같은 서버여도 됨) | 애플리케이션 / 프록시 (Vitess 등) | 스키마를 다른 서버로 옮기면 늘어남 |
| 물리 샤딩 | 여러 서버 | 애플리케이션 / 프록시 | 서버 수만큼 |

MySQL에서 `SCHEMA`와 `DATABASE`는 같은 말이다.

## 스키마 샤딩은 물리 샤딩의 준비 단계

스키마 샤딩은 라우팅을 두 단계로 나눈다.

```
user_id ──hash──▶ 논리 샤드 번호 (고정, 예: 0~1023)
                    └─ 매핑표 ──▶ 물리 서버 (바뀔 수 있음)
```

- 키 → 논리 샤드는 한 번 정하면 바뀌지 않는다.
- 논리 샤드 → 서버는 매핑표 한 줄이라 언제든 바꿀 수 있다.
- 서버를 늘릴 때는 스키마 몇 개를 통째로 새 서버에 복제하고 매핑표만 바꾼다. 행을 다시 해시하지 않는다.

Pinterest는 MySQL 데이터베이스 수천 개를 논리 샤드로 두고 적은 수의 서버에 나눠 담은 뒤, 서버를 늘릴 때 데이터베이스 단위로 옮겼다.[^pinterest-sharding]

`id % 서버수`로 서버에 바로 매핑하면 서버를 2대에서 3대로 늘릴 때 약 2/3의 행이, 3대에서 4대로 늘릴 때 약 3/4의 행이 이동한다. 논리 샤드 8개를 매핑표로 옮기면 각각 약 1/4만 이동한다.

## 한 서버 안에서도 파티셔닝으로 안 되는 것

| 항목 | 파티셔닝 | 스키마 분리 |
|---|---|---|
| 유니크 키 / PK | 모든 유니크 키에 파티션 키 컬럼이 들어가야 한다 | 스키마마다 자유롭다 |
| 인덱스 | 파티션별 로컬 인덱스만 있다. 파티션 키 없는 조회는 모든 파티션을 탐색한다 | 앱이 샤드를 정한 뒤 그 스키마만 조회한다 |
| DDL | 테이블 전체에 한 번에 적용, 메타데이터 락도 전체 | 스키마 하나씩 순차 적용(카나리) |
| 권한 | 파티션 단위 GRANT 없음 | `GRANT ... ON tenant_a.*` |
| 개수 | 테이블당 최대 8192 파티션 | 사실상 제한 없음 |
| FK | InnoDB 파티션 테이블은 FK 미지원 | 지원 |

파티셔닝의 유니크 키 규칙과 개수·FK 제한은 MySQL 매뉴얼에 있다.[^mysql-partition-keys][^mysql-partition-limits]

## 파티셔닝이 맞는 경우

- 로그·이력 테이블을 월별로 나누고 오래된 달을 `DROP PARTITION`으로 바로 지울 때.
- 조회 조건에 항상 파티션 키(날짜 등)가 들어가 파티션 프루닝이 될 때.
- 애플리케이션 코드를 바꾸지 않고 큰 테이블을 관리하고 싶을 때.

두 방식은 같이 쓸 수 있다. 사용자 기준으로 스키마 샤딩을 하고, 샤드 안의 로그 테이블은 월별로 파티셔닝한다.

## 결정 기준

| 상황 | 선택 |
|---|---|
| 앞으로도 서버 1대에 들어감, 큰 테이블 관리가 목적 | 파티셔닝 |
| 지금은 충분하지만 몇 년 안에 서버 1대를 넘을 것 | 스키마 샤딩(논리 샤드를 넉넉히) |
| 이미 서버 1대 한계를 넘음 | 물리 샤딩 + 논리 샤드 매핑표 |
| 멀티테넌트에서 고객별 격리·백업·삭제가 필요 | 테넌트별 스키마 |

## 스키마 샤딩의 비용

- 샤드를 넘는 조인·트랜잭션·집계를 애플리케이션이 처리해야 한다. 같은 서버일 때 되는 스키마 간 조인에 기대면 나중에 옮길 수 없다.
- 전역 유니크 ID가 필요하다. `AUTO_INCREMENT`는 스키마마다 따로 증가한다.
- 스키마가 수천 개면 마이그레이션, 모니터링, 커넥션 관리가 복잡해진다.

# Questions

- 2026-11-29: "같은 내용의 데이터를 다른 스키마로 나누는건 이해가 안돼요. 이건 파티셔닝으로 충분히 해결이 되는 것 같아서요." (요약. 원래 질문은 스키마 샤딩·물리 샤딩·파티셔닝 세 방식을 비교하며 HTML과 canvas로 정리해 달라는 요청. 후속: "물리적인 DB로 이동할 것을 고려한 설계군요. 이해하였습니다.")

# Related

- [MySQL 보조 인덱스와 Cassandra 파티션 키](/db-secondary-index-vs-partition-key.md) (키로 데이터 위치를 정하는 다른 방식)
- [시뮬레이션 페이지](/pages/mysql-schema-sharding-vs-partitioning.html) (서버를 늘릴 때 파티셔닝, 직접 해시, 스키마 샤딩에서 행이 얼마나 움직이는지 canvas로 보여 준다)

[^pinterest-sharding]: Sharding Pinterest: How we scaled our MySQL fleet
[^mysql-partition-keys]: MySQL Reference Manual — Partitioning Keys, Primary Keys, and Unique Keys
[^mysql-partition-limits]: MySQL Reference Manual — Restrictions and Limitations on Partitioning
