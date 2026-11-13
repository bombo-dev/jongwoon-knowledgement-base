---
type: Concept
title: OKF 지식 번들과 Concept
description: Google Cloud의 Open Knowledge Format(OKF) v0.2가 지식을 번들과 Concept 단위로 나누고 출처·신뢰·수명을 적는 방식.
tags: [general, okf, knowledge-management, markdown]
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-11-13T09:44:46Z }
sources:
  - id: okf-spec
    resource: https://github.com/GoogleCloudPlatform/open-knowledge-format/blob/main/SPEC.md
    title: Open Knowledge Format (OKF) v0.2
    author: team:google-cloud
---

# Summary

- OKF(Open Knowledge Format)는 Google Cloud가 공개한 지식 표현 형식이다. 사람과 AI 에이전트가 함께 읽고 쓰게 만들었다.[^okf-spec]
- 형식은 아주 단순하다. YAML frontmatter가 붙은 markdown 파일을 디렉터리에 모아 두면 된다. 스키마 레지스트리도, 필수 도구도 없다.
- 디렉터리 전체가 **Knowledge Bundle**이고, markdown 파일 하나가 **Concept**(지식 단위) 하나다. 기록 단위는 질문이 아니라 주제다.
- frontmatter에서 꼭 필요한 키는 `type` 하나다. 나머지(출처, 신뢰, 수명)는 선택이지만, 에이전트가 계속 고쳐 쓰는 저장소라면 쓰는 것이 좋다.

# Details

## 왜 만들었나

에이전트가 지식 저장소를 계속 쓰고 고치는 경우가 늘었다. 사람이 한 번 쓰고 끝내던 때와 달리, 읽는 쪽은 네 가지를 알아야 한다.

| 질문 | OKF 필드 |
|---|---|
| 무엇을 근거로 만들었나 (provenance) | `sources` |
| 얼마나 믿을 수 있나 (trust) | `generated`, `verified` |
| 아직 맞는 내용인가 (freshness) | `stale_after` |
| 현재 버전인가 (lifecycle) | `status` |

OKF v0.2는 이 네 가지를 frontmatter 표준 키로 정했다. 그 밖의 것은 만드는 사람이 정한다.

## 번들 구조

- 번들은 markdown 파일로 된 디렉터리 트리다. 하위 디렉터리로 묶어도 되고, 평평하게 둬도 된다.
- Git 저장소로 배포하기를 권한다. 이력, 작성자, diff를 그대로 얻기 때문이다.
- 예약 파일명은 두 개다. 이 이름으로는 Concept 파일을 만들 수 없다.
  - `index.md`는 디렉터리 목록이다. 에이전트가 전체를 다 읽지 않고 필요한 곳만 찾아 들어가게 돕는다.
  - `log.md`는 날짜별 변경 이력이다.
- Concept ID는 번들 안 파일 경로에서 `.md`를 뺀 것이다. 그래서 파일 이름을 바꾸면 링크가 깨진다.

## Concept 문서

- frontmatter + markdown 본문으로 이루어진다.
- `type`은 중앙에서 정해 두지 않는다. 만드는 사람이 알아보기 쉬운 값을 고르고, 읽는 쪽은 모르는 값이 와도 거부하지 않는다.
- 권장 키는 `title`, `description`, `resource`, `tags`다. 이 밖의 키를 더해도 된다.
- 본문에 꼭 있어야 하는 섹션은 없다. 제목, 목록, 표, 코드 블록 같은 구조적 markdown을 권한다.
- 출처는 본문 끝 목록 대신 각주로 단다. 각주 라벨은 `sources[].id`와 맞춘다.

## 신뢰와 수명

- `generated`는 누가 썼는지, `verified`는 누가 확인했는지를 적는다. 쓴 사람과 확인한 사람이 다를 수 있어서 둘을 나눴다.
- 작성자(actor) 표기 규칙: 사람은 `human:<id>`, 에이전트는 `<producer>/<version>`, 자동 프로세스는 `process:<id>`.
- 신뢰 단계는 `verified`로 정해진다.
  - `verified`가 없으면 unverified다.
  - `human:`이 아닌 actor만 확인했으면 machine-confirmed다.
  - `human:` actor가 확인했으면 human-reviewed다.
- `status`는 `draft`, `stable`, `deprecated` 중 하나다. 없으면 `stable`로 본다.
- `stale_after`는 상대 기간이 아니라 절대 시각으로 쓴다. 지금 시각과 비교만 하면 오래됐는지 바로 알 수 있다.

## 적합 조건 (§11)

1. 예약 파일을 뺀 모든 `.md`에 파싱 가능한 frontmatter가 있다.
2. 모든 frontmatter에 비어 있지 않은 `type`이 있다.
3. `index.md`, `log.md`가 있으면 정해진 구조를 따른다.

읽는 쪽은 선택 키가 없거나, 모르는 `type`이나 키가 있거나, 링크가 깨졌다는 이유로 번들을 거부하면 안 된다.

# Examples

`type`만 있어도 적합한 Concept이다.

```markdown
---
type: Concept
---

내용
```

신뢰와 수명 키를 함께 쓴 예:

```yaml
---
type: Concept
title: Kubernetes CPU limits와 스로틀링
tags: [devops, kubernetes]
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-11-13T09:00:00Z }
verified: { by: human:jongwoon, at: 2026-11-14T10:00:00Z }
sources:
  - id: k8s-docs
    resource: https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/
stale_after: 2027-11-13T00:00:00Z
---
```

# Related

- [지식 저장소 작성 지침](/README.md) — OKF를 이 저장소에 맞게 적용한 규칙
- [지식 기록 파이프라인](/kb-record-pipeline.md) — 이 형식으로 기록을 남기는 절차

# Questions

- 2026-11-13: "OKF 에서는 어떻게 처리하고 있나요?" (기록 단위를 질문 하나로 할지 주제 하나로 할지 고를 때)
- 2026-11-13: "저장소 관련 지침은 OKF (Open Knowledge Format) Google Cloud를 참조합니다. 해당 지식 저장소는 Git으로 관리하여 Github repo를 따로 추가합니다."

[^okf-spec]: Open Knowledge Format (OKF) v0.2
