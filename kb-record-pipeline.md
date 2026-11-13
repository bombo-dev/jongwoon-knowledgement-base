---
type: How-to
title: 지식 기록 파이프라인
description: Claude Code에서 "기록해줘"로 질문을 윤문해 이 저장소에 PR로 남기고 자동 머지하는 절차와 구성.
tags: [meta, claude-code, kb-record, github-actions]
resource: /pages/kb-record-pipeline.html
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-11-13T09:44:46Z }
sources:
  - id: kb-pipeline-artifact
    resource: https://claude.ai/artifact/HFcXanRT3EbnNCFnQ48XHk
    title: 지식 기록 파이프라인 (계획 페이지 artifact)
  - id: slop-rewrite
    resource: https://github.com/byungjunjang/slop-rewrite
    title: slop-rewrite (한국어 윤문 스킬)
---

# Summary

Claude Code에 한 질문을 "기록해줘" 한마디로 지식 저장소에 남기는 파이프라인이다. `kb-record` 스킬이 초안을 쓰고, slop-rewrite가 토스 문체로 윤문하고, OKF 검사를 통과하면 `kb/` 브랜치 PR을 GitHub Actions가 자동으로 머지한다. 단계와 결정 사항은 [계획 페이지](/pages/kb-record-pipeline.html)에 정리했다.

# Details

## 구성 요소

| 요소 | 위치 | 역할 |
|---|---|---|
| `kb-record` | `~/.claude/skills/kb-record/` | 기록 절차를 이끄는 스킬 |
| `slop-rewrite` | `~/.claude/vendor/slop-rewrite` + `~/.claude/skills/slop-rewrite/` | 한국어 윤문[^slop-rewrite] |
| `styleguide-builder`, `taste-builder` | `~/.claude/skills/` | 윤문용 문체 가이드와 취향 만들기 |
| `okf_check.py` | 저장소 `scripts/` | OKF 적합 조건과 저장소 규칙 검사 |
| `okf-check` 워크플로 | 저장소 `.github/workflows/` | PR 검사, 자동 머지, 브랜치 삭제 |
| `git-master` | Claude Code 에이전트 | 브랜치, 커밋, push, PR |

## 정한 것 (계획 페이지 질문의 답)

- 기록은 내가 "기록해줘"라고 할 때만 남긴다. 자동으로 기록하지 않는다.
- 대상은 Claude Code에서 한 문의다. claude.ai에서 만든 산출물은 HTML로 바꿔 함께 기록한다.
- 내가 요청한 HTML은 항상 `pages/`에 넣고 주제 파일에서 연결한다.
- 윤문은 토스 문체로 한다. 윤문 결과를 넣은 뒤 PR과 머지는 자동으로 이어진다.
- git 작업은 매번 `git-master`에 맡긴다.

## 설치하며 알게 된 것

- slop-rewrite 저장소를 통째로 `~/.claude/skills/`에 clone하면 스킬로 잡히지 않는다. 본체는 `~/.claude/vendor/`에 두고, `~/.claude/skills/<이름>/SKILL.md`에 본체를 가리키는 진입 스킬을 둔다.
- venv를 slop-rewrite 저장소 안에 만들면 `run_ci`의 import 검사가 site-packages까지 훑어 실패한다. 저장소 밖(`~/.claude/vendor/slop-rewrite-venv`)에 둔다.
- 무료 계정의 private 저장소에서는 branch protection을 쓸 수 없어서 `gh pr merge --auto`도 쓸 수 없다. 그래서 Actions 워크플로가 검사를 통과한 `kb/` PR을 `GITHUB_TOKEN`으로 직접 squash 머지한다.
- `GITHUB_TOKEN`으로 머지하면 저장소의 "머지 후 브랜치 자동 삭제" 설정이 동작하지 않는다. 워크플로에서 API로 브랜치를 지운다.
- 기록할 때마다 `index.md`와 `log.md`가 바뀐다. 열린 `kb/` PR이 있으면 새 기록을 시작하지 않는다.

## 계획 페이지와 달라진 점

계획 페이지 4단계에는 전역 CLAUDE.md를 고친다고 적었지만 실제로는 고치지 않았다. "기록해줘"라고 할 때만 기록하기로 정해서 스킬의 발동 조건만으로 충분해졌기 때문이다. 계획 페이지의 답변 저장 기능은 claude.ai에서만 동작해서, 저장소에 넣은 사본에서는 답변을 저장할 수 없다.

# Examples

```text
나: (질문하고 답을 받은 뒤) 기록해줘
Claude: kb-record 실행
  1. 열린 kb/ PR 확인 → 0개
  2. git-master: main 동기화
  3. 주제 정하기 → 초안 → 토스 문체 윤문
  4. okf_check.py 통과
  5. git-master: kb/<concept-id> 브랜치, 커밋, PR
  6. Actions: 검사 → squash 머지 → 브랜치 삭제
```

# Related

- [OKF 지식 번들과 Concept](/okf-knowledge-bundle.md) — 기록 형식의 바탕
- [지식 저장소 작성 지침](/README.md) — 이 파이프라인이 따르는 규칙의 정본

# Questions

- 2026-11-13: "앞으로 제가 claude로 하는 문의에 대해 기록을 남길 수 있도록 합니다. ... 기록은 이해하기 쉽도록 항상 윤문을 거칩니다. https://github.com/byungjunjang/slop-rewrite 해당 깃허브를 보고 user scope에 윤문 스킬을 추가합니다. 이에 필요한 단계를 html로 정리해주세요." (요약함)

[^slop-rewrite]: slop-rewrite (한국어 윤문 스킬)
