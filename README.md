---
type: Guide
title: 지식 저장소 작성 지침
description: 이 저장소에 질문과 배운 것을 OKF v0.2 형식으로 기록하는 규칙.
tags: [meta, guide]
status: stable
generated: { by: claude-code/claude-opus-5-5, at: 2026-11-13T12:00:00Z }
verified: { by: human:jongwoon, at: 2026-11-13T00:00:00Z }
sources:
  - id: okf-spec
    resource: https://github.com/GoogleCloudPlatform/open-knowledge-format/blob/main/SPEC.md
    title: Open Knowledge Format (OKF) v0.2
    author: team:google-cloud
  - id: slop-rewrite
    resource: https://github.com/byungjunjang/slop-rewrite
    title: slop-rewrite (한국어 윤문 스킬)
---

# 목적

내가 묻고 궁금해한 것을 주제별 지식으로 쌓는다. 사람(나)과 에이전트(Claude) 모두 읽고 쓸 수 있어야 한다.
형식은 Google Cloud의 Open Knowledge Format(OKF) v0.2를 따른다.[^okf-spec]
이 저장소 전체가 하나의 **Knowledge Bundle**이다.

# 핵심 규칙 (요약)

1. **파일 하나 = 주제(Concept) 하나.** 질문 하나마다 파일을 만들지 않는다.
2. 같은 주제를 다시 물으면 **기존 파일을 보강**한다. 새 파일을 만들지 않는다.
3. 질문 원문은 주제 파일의 `# Questions` 섹션에 날짜와 함께 쌓는다.
4. 바뀐 내용은 `log.md`에 남기고, 새 파일은 `index.md`에 등록한다.
5. AI가 쓴 내용은 `status: draft`로 시작한다. 내가 읽고 이해했다고 확인하면 `verified`를 달고 `stable`로 바꾼다.
6. 기록은 내가 **"기록해줘"라고 할 때만** 남긴다. Claude Code의 `kb-record` 스킬이 맡는다.
7. 본문은 저장소에 넣기 전에 **항상 윤문**한다(slop-rewrite, 토스 문체).
8. 내가 요청한 HTML 산출물은 **항상** `pages/`에 저장하고 주제 파일에서 연결한다.
9. 변경은 `kb/` 브랜치 PR로 올린다. 검사를 통과하면 GitHub Actions가 자동으로 머지한다.

# 디렉터리 구조

평평하게 둔다. 모든 주제 파일은 루트에 있다. 분류는 `tags`로만 한다.

```
jongwoon-knowledgement-base/
  README.md          # 이 지침 (type: Guide)
  index.md           # 전체 목록. 예약 파일
  log.md             # 변경 이력. 예약 파일
  <topic>.md         # 주제 파일 (Concept)
  pages/             # 내가 요청한 HTML 산출물. 주제 파일에서 연결한다
  references/        # 선택. 외부 자료 사본·코드 (OKF §6.3 관례)
  scripts/           # 적합성 검사 스크립트 (okf_check.py)
  viewer/            # GitHub Pages 뷰어 (React). 이 저장소의 문서를 읽어 보여 준다
  .github/workflows/ # PR 검사·자동 머지·Pages 배포
```

- `index.md`, `log.md`는 OKF 예약 파일명이다. 주제 파일 이름으로 쓰지 않는다.
- 루트의 다른 `.md` 파일은 모두 주제 파일로 취급된다. 그래서 `README.md`에도 frontmatter가 있다.
- `pages/`, `references/`, `scripts/`, `viewer/`, `.github/` 아래에는 `.md` 파일을 두지 않는다. 두면 주제 파일로 취급되어 검사에 걸린다.
- 뷰어는 https://bombo-dev.github.io/jongwoon-knowledgement-base/ 에서 본다. main이 바뀔 때마다 `pages` 워크플로우가 다시 배포한다.

# 파일 이름 (Concept ID)

- 파일 경로에서 `.md`를 뺀 것이 Concept ID다. 링크가 깨지지 않게 **한 번 정하면 바꾸지 않는다.**
- 영어 소문자 kebab-case로 쓴다. 예: `k8s-cpu-limits.md`, `react-useeffect-cleanup.md`
- 기술 이름을 앞에 둔다. 그러면 평평한 구조에서도 같은 기술끼리 모여 정렬된다.
- 너무 넓은 이름(`kubernetes.md`)은 쓰지 않는다. 질문이 실제로 다루는 범위로 이름을 짓는다.

# 주제 파일 형식

## Frontmatter

```yaml
---
type: Concept                       # 필수
title: Kubernetes CPU limits와 스로틀링
description: CPU limit이 CFS quota로 동작해 스로틀링을 일으키는 원리.
tags: [devops, kubernetes, linux]   # 첫 태그는 분야 태그
status: draft                       # draft | stable | deprecated
generated: { by: claude-code/claude-opus-5-5, at: 2026-11-13T09:00:00Z }
verified: { by: human:jongwoon, at: 2026-11-14T10:00:00Z }   # 내가 확인한 뒤에만
sources:
  - id: k8s-docs
    resource: https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/
    title: Resource Management for Pods and Containers
stale_after: 2027-11-13T00:00:00Z   # 선택. 빨리 바뀌는 기술에만
---
```

| 키 | 필수 | 규칙 |
|---|---|---|
| `type` | 필수 | 아래 **type 목록**에서 고른다. |
| `title` | 권장 | 한국어로 쓴다. 기술 용어는 원어 그대로 쓴다. |
| `description` | 필수(이 저장소 규칙) | 한 문장. `index.md`에 그대로 옮긴다. |
| `tags` | 필수(이 저장소 규칙) | 첫 태그는 분야 태그 하나: `devops`, `backend`, `frontend`, `general`. 저장소 운영 문서만 `meta`를 쓴다. 그 뒤에 기술 태그를 쓴다. |
| `status` | 필수(이 저장소 규칙) | 처음에는 `draft`로 쓴다. 확인 후 `stable`로 바꾼다. 더는 맞지 않으면 `deprecated`로 바꾼다. |
| `generated` | 필수(이 저장소 규칙) | `by`는 작성자, `at`은 내용이 **의미 있게** 마지막으로 바뀐 시점이다. 오타 수정으로는 바꾸지 않는다. |
| `verified` | 선택 | 내가 읽고 이해했다고 확인했을 때만 단다. 다시 확인하면 목록에 항목을 추가한다. |
| `sources` | 권장 | 근거 자료. 본문에서 인용하는 자료에는 `id`를 단다. |
| `stale_after` | 선택 | 버전에 민감한 내용(도구 사용법, 가격 등)에만 단다. 절대 시각으로 쓴다. |

- 모든 시각은 UTC 오프셋이 있는 ISO 8601로 쓴다. 예: `2026-11-13T09:00:00Z`
- 작성자 표기(OKF §7 actor 규칙):
  - 나: `human:jongwoon`
  - Claude Code: `claude-code/<모델 ID>`. 예: `claude-code/claude-opus-5-5`
  - 자동 스크립트: `process:<이름>`

### type 목록

OKF는 type을 고정하지 않는다. 이 저장소에서는 아래 값만 쓴다. 새 값이 필요하면 이 표에 먼저 추가한다.

| type | 쓰는 경우 |
|---|---|
| `Concept` | 원리·개념 설명 ("X는 왜/어떻게 동작하나") |
| `How-to` | 절차·방법 ("X를 하려면") |
| `Comparison` | 둘 이상의 선택지 비교 ("X vs Y") |
| `Troubleshooting` | 증상 → 원인 → 해결 |
| `Guide` | 저장소 운영 규칙 (이 파일) |

## Body

구조적 markdown(제목, 목록, 표, 코드 블록)을 쓴다. 긴 줄글은 피한다. 섹션 순서는 다음과 같다.

```markdown
# Summary
핵심을 3~5줄로. 나중에 이것만 읽어도 기억이 나야 한다.

# Details
원리, 동작 방식, 주의할 점.

# Examples
코드나 명령 예시.

# Questions
- 2026-11-14: "limit 없이 request만 두면 어떻게 되나요?"
- 2026-11-13: "CPU limit을 걸면 왜 느려지나요?"

# Related
- [CPU 스케줄링](/linux-cpu-scheduling.md) — 이 문서의 바탕 개념
```

- `# Summary`와 `# Questions`는 필수다. 나머지는 해당될 때만 쓴다.
- `# Questions`에는 **내가 실제로 한 질문 원문**을 최신순으로 쌓는다. 너무 길면 요약하고, 요약했다고 표시한다.
- 출처는 각주로 단다. 각주 라벨은 `sources[].id`와 같아야 한다.
  ```markdown
  CPU limit은 CFS quota로 강제된다.[^k8s-docs]

  [^k8s-docs]: Resource Management for Pods and Containers
  ```

## 링크

- 다른 주제 파일은 **`/`로 시작하는 저장소 기준 경로**로 링크한다. 예: `[CPU 스케줄링](/linux-cpu-scheduling.md)`
- 아직 없는 주제에 링크해도 된다. 깨진 링크는 "아직 쓰지 않은 지식"이라는 뜻이다.
- 링크가 어떤 관계인지(바탕 개념, 대안, 후속 질문 등)는 링크 옆 문장으로 적는다.

# HTML 산출물

내가 요청해서 만든 HTML 페이지(claude.ai artifact 포함)는 항상 저장소에 넣는다.

- 위치: `pages/<concept-id>.html`. 이름은 그 HTML이 다루는 주제 파일의 Concept ID와 같게 짓는다.
  - 한 주제에 HTML이 둘 이상이면 `pages/<concept-id>-<설명>.html`로 짓는다.
- 연결: 주제 파일의 `resource`에 `/pages/<파일>.html`을 적는다. 주제 파일 하나에 HTML이 여럿이면 `# Related`에 링크로 단다.
  - `pages/`의 모든 HTML은 적어도 한 주제 파일에서 연결되어야 한다. 연결되지 않은 HTML은 검사에 걸린다.
- artifact에서 가져온 HTML이면 주제 파일의 `sources`에 artifact URL을 남긴다.
- HTML 안의 글은 윤문하지 않는다. 화면 문구까지 바꾸면 페이지가 깨질 수 있기 때문이다. 주제 파일 본문만 윤문한다.
- 산출물 없이 대화로만 끝난 문의는 HTML을 만들지 않는다.

# 윤문

기록하는 본문은 저장소에 넣기 전에 항상 윤문한다. 이해하기 쉬운 글이 목적이다.

- 도구: user scope 스킬 `slop-rewrite`. 본체는 `~/.claude/vendor/slop-rewrite`에 있다.[^slop-rewrite]
- 문체: **토스 문체** 가이드를 쓴다.
- 장소: 저장소 밖 임시 폴더(세션 scratchpad)에서 한다. slop-rewrite는 원본 옆에 `.taste.md`와 `.taste-notes.md`를 만든다. 이 파일들이 저장소에 들어오면 검사에 걸린다.
- 범위: **본문만** 윤문한다.
  1. frontmatter를 떼어 둔다.
  2. 본문에서 `# Questions` 섹션을 떼어 둔다. 질문 원문은 내가 한 말 그대로 남긴다.
  3. 남은 본문을 윤문한다. 코드 블록·표·인용·각주 라벨은 slop-rewrite가 고정 구역으로 지킨다.
  4. frontmatter와 `# Questions`를 다시 붙인다.
- 검수: 윤문 뒤 `scripts/okf_check.py`로 각주 라벨이 `sources[].id`와 여전히 맞는지 확인한다.
- 실패: slop-rewrite 검수가 끝내 FAIL이면 윤문 전 초안을 넣는다. `log.md` 항목 끝에 `(윤문 실패)`를 적는다.
- 확인: 윤문은 뜻이 뒤집혔는지까지 보장하지 못한다. 그래서 윤문한 기록도 `draft`다. 내가 읽고 확인해야 `stable`이 된다.

# 기록 절차

내가 "기록해줘"라고 하면 `kb-record` 스킬이 다음 순서를 따른다.

1. **기존 주제 찾기.** `index.md`와 파일 이름, `tags`, `description`을 검색한다.
2. **있으면 보강한다.**
   - `# Questions` 맨 위에 질문을 추가한다.
   - 새로 알게 된 내용을 `# Summary`, `# Details`에 녹인다. 문단을 덧붙이지 말고 다시 정리한다.
   - 내용이 의미 있게 바뀌었으면 `generated`를 갱신한다. 이미 `stable`이었다면 `draft`로 되돌린다.
3. **없으면 새로 만든다.** 위 형식에 맞춰 파일을 만들고 `index.md`에 등록한다.
4. **주제가 둘 이상이면 나눈다.** 한 질문이 독립된 두 주제에 걸치면 파일을 두 개로 나누고 서로 링크한다.
5. **윤문한다.** 위 **윤문** 절을 따른다.
6. **HTML을 붙인다.** 요청한 HTML 산출물이 있으면 위 **HTML 산출물** 절을 따른다.
7. **`log.md`에 남긴다.**
8. **검사한다.** `python3 scripts/okf_check.py`가 통과해야 한다.
9. **PR로 올린다.** 아래 **Git 규칙**을 따른다.

## 쪼개기와 합치기

- 한 파일이 따로 물을 수 있는 두 주제를 다루면 나눈다.
- 원래 파일 이름은 바꾸지 않는다. 남은 주제를 유지하고, 떼어 낸 주제를 새 파일로 만든다.
- 두 파일이 사실상 같은 주제면 하나로 합친다. 없어지는 쪽은 지우지 않는다. 아래 **폐기**를 따른다.

## 폐기

틀렸거나 더는 맞지 않는 주제는 지우지 않는다.

- `status: deprecated`로 바꾼다.
- 본문 맨 위에 대체 문서 링크를 단다. 예: `> 대체: [새 문서](/new-topic.md)`
- `log.md`에 `**Deprecation**`으로 남긴다.

# index.md 규칙

- 루트 `index.md`의 frontmatter에는 `okf_version: "0.2"`만 둔다. 하위 디렉터리의 `index.md`에는 frontmatter를 두지 않는다.
- 분야 태그별로 섹션을 나눈다. 각 섹션 안에서는 파일 이름 순으로 정렬한다.
- 형식: `* [title](/파일.md) - description`
- `deprecated` 문서는 맨 아래 `# Deprecated` 섹션으로 옮긴다.

# log.md 규칙

- 날짜(`## YYYY-MM-DD`)별로 묶고 최신순으로 쓴다.
- 항목은 `* **동사**: 내용` 형식으로 쓴다. 동사는 `Creation`, `Update`, `Split`, `Merge`, `Deprecation`, `Verification` 중 하나다.
- 질문 때문에 생긴 변경이면 질문을 한 줄로 요약해 함께 적는다.

```markdown
## 2026-11-13
* **Creation**: [Kubernetes CPU limits와 스로틀링](/k8s-cpu-limits.md) — "CPU limit을 걸면 왜 느려지나요?"
* **Verification**: [CPU 스케줄링](/linux-cpu-scheduling.md) — 직접 읽고 확인
```

# 신뢰도 (draft → stable)

OKF의 trust tier(§5.3)를 내 학습 상태로 쓴다.

| 상태 | frontmatter | 의미 |
|---|---|---|
| 미확인 | `verified` 없음, `status: draft` | AI가 썼고, 나는 아직 확인하지 않았다. |
| 확인됨 | `verified: { by: human:jongwoon, ... }`, `status: stable` | 내가 읽었고, 남에게 설명할 수 있다. |
| 폐기 | `status: deprecated` | 더는 맞지 않는다. 기록으로만 남긴다. |

- `human:jongwoon` verified는 **내가 직접 확인했을 때만** 단다. 에이전트가 스스로 달지 않는다.
- `draft`가 오래 쌓이면 복습 목록으로 쓴다.

# Git 규칙

- 원격: GitHub private 저장소 `bombo-dev/jongwoon-knowledgement-base`
- `main`에 직접 push하지 않는다. 변경은 모두 PR로 올린다.
- 저장소 상태를 바꾸는 git 작업(브랜치, 커밋, push, PR)은 Claude Code의 `git-master` 에이전트가 맡는다.
- 흐름:
  1. 시작 전에 `main`을 최신으로 맞춘다(`git switch main && git pull --ff-only`).
  2. 열린 `kb/` PR이 있으면 새 기록을 시작하지 않는다. `index.md`와 `log.md`는 기록마다 바뀌어서 동시에 열면 충돌하기 때문이다. 먼저 열린 PR이 머지되기를 기다린다.
  3. 브랜치 `kb/<concept-id>`를 만든다. 같은 이름이 이미 있으면 `-<YYYYMMDD>`를 붙인다.
  4. 기록 하나(질문 한 번에 생긴 변경 전체)를 커밋 하나에 담는다.
  5. push하고 PR을 연다. PR 제목은 커밋 제목과 같다.
  6. GitHub Actions의 `okf-check`가 검사한다. `kb/` 브랜치 PR이 통과하면 자동으로 squash 머지하고 브랜치를 지운다.
  7. 검사가 실패하면 머지하지 않는다. 고친 커밋을 같은 브랜치에 push하면 다시 검사한다.
- 커밋 메시지 형식: `<동사>(<concept-id>): <요약>`
  - 예: `create(k8s-cpu-limits): CPU limit과 CFS 스로틀링`
  - 예: `update(react-useeffect-cleanup): cleanup 실행 시점 질문 추가`
  - 여러 파일이 바뀌면 대표 주제 하나를 쓴다.
- 비밀값(토큰, 비밀번호, 내부 URL)과 회사 내부 정보는 기록하지 않는다.

# 적합성 점검

OKF v0.2 적합 조건(§11)과 이 저장소 규칙이다. `python3 scripts/okf_check.py`가 아래 항목을 기계로 검사한다. PR마다 GitHub Actions도 같은 검사를 돌린다.

- [ ] `index.md`, `log.md`를 뺀 모든 `.md`에 파싱 가능한 frontmatter가 있다.
- [ ] 모든 frontmatter에 비어 있지 않은 `type`이 있다.
- [ ] `description`, `tags`(첫 태그는 분야), `status`, `generated`가 있다.
- [ ] 본문에 `# Summary`와 `# Questions`가 있다.
- [ ] 새 파일이 `index.md`에 등록되어 있다.
- [ ] 변경이 `log.md`에 남아 있다.
- [ ] 본문 각주 라벨(`[^id]`)이 모두 `sources[].id`에 있다.
- [ ] `pages/`의 모든 HTML이 주제 파일에서 연결되어 있다.
- [ ] `.taste.md`, `.taste-notes.md` 같은 윤문 부산물이 없다.

[^okf-spec]: Open Knowledge Format (OKF) v0.2
[^slop-rewrite]: slop-rewrite (한국어 윤문 스킬)
