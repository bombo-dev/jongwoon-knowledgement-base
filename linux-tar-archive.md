---
type: Concept
title: Linux tar 아카이브와 압축
description: tar가 테이프 백업용으로 생긴 이유, 묶기(tar)와 압축(gzip·xz)이 나뉜 까닭과 압축하지 않는 경우, zip과의 차이, cvf·xvf 옵션 글자의 뜻.
tags: [devops, linux, shell]
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-15T12:41:52Z }
sources:
  - id: gnu-tar
    resource: https://www.gnu.org/software/tar/manual/
    title: GNU tar Manual
---

# Summary

`tar`는 tape archive의 줄임말로, 여러 파일을 권한·소유자·시각 정보와 함께 하나의 연속된 데이터로 묶는 도구다. `tar`는 묶기만 하고 압축은 gzip·xz 같은 별도 도구가 맡는다. 그래서 압축한 `.tar.gz`와 압축하지 않은 `.tar`가 둘 다 쓰인다. 자주 쓰는 `cvf`는 create·verbose·file, `xvf`는 extract·verbose·file의 머리글자다.

# Details

## tar가 생긴 이유

`tar`는 1979년 Unix V7에서 파일을 자기 테이프에 백업하려고 만들었다.

- 테이프는 앞에서부터 차례로만 읽고 쓸 수 있다. 디스크처럼 원하는 위치로 바로 건너뛸 수 없다.
- 그래서 여러 파일을 하나의 연속된 데이터 흐름으로 이어 붙여야 했다.
- 이어 붙일 때 파일 내용과 함께 이름, 권한, 소유자, 수정 시각을 기록한다. 덕분에 풀면 원래 상태로 돌아온다.

지금은 테이프를 거의 쓰지 않지만, 여러 파일을 권한 정보까지 하나로 묶는 쓰임새는 그대로 남았다.

## 묶기와 압축이 나뉜 이유

`tar`는 묶기만 하고 압축하지 않는다. 한 프로그램은 한 가지 일만 잘하게 만드는 Unix 설계 방식 때문이다. 압축은 `gzip`, `bzip2`, `xz`, `zstd` 같은 별도 도구가 맡는다. `z` 옵션은 `tar`로 묶은 결과를 `gzip`에 넘기는 일을 대신해 줄 뿐이다.

| 압축 옵션 | 도구 | 확장자 |
|---|---|---|
| `z` | gzip | `.tar.gz`, `.tgz` |
| `j` | bzip2 | `.tar.bz2` |
| `J` | xz | `.tar.xz` |

압축하지 않는 편이 나을 때도 있다.

- jpg, mp4, zip처럼 이미 압축된 파일은 다시 압축해도 크기가 거의 줄지 않고 CPU 시간만 든다.
- 같은 서버 안에서 옮기거나 네트워크가 빠르면 압축하는 시간이 더 아깝다.
- 압축하지 않은 `.tar`에는 `r` 옵션으로 파일을 덧붙일 수 있다. 압축한 아카이브에는 덧붙일 수 없다.

## zip과의 차이

| | `zip` | `tar.gz` |
|---|---|---|
| 압축 방식 | 파일마다 따로 압축한 뒤 묶음 | 전부 묶은 뒤 한꺼번에 압축 |
| 파일 하나만 꺼내기 | 빠름 | 앞에서부터 풀어 가야 해서 느림 |
| 압축률 | 보통 | 비슷한 파일이 많으면 더 좋음 |
| Unix 권한·소유자 | 일부만 보존 | 보존 |

## 옵션 글자의 뜻

| 글자 | 뜻 | 역할 |
|---|---|---|
| `c` | create | 아카이브를 새로 만든다 |
| `x` | extract | 아카이브를 푼다 |
| `t` | list | 내용만 본다(풀지 않음) |
| `v` | verbose | 처리하는 파일 이름을 하나씩 출력한다 |
| `f` | file | 바로 다음 인자를 아카이브 파일 이름으로 쓴다 |
| `z` | gzip | gzip으로 압축하거나 푼다 |

- `f`는 맨 뒤에 둔다. `f` 바로 다음 인자가 파일 이름이라서 `tar cfv a.tar`처럼 쓰면 `v`가 파일 이름으로 읽힌다.
- `tar`는 대시 없이 써도 된다. 대시로 옵션을 표시하는 관례가 생기기 전부터 있던 명령이라 `tar cvf`와 `tar -cvf`가 둘 다 동작한다.
- `f`를 빼면 `tar`는 아카이브 대신 표준 입력·출력을 쓴다. 테이프 장치를 기본으로 쓰던 흔적이다.

# Examples

```bash
tar cvf backup.tar dir/       # 묶기만 함
tar czvf backup.tar.gz dir/   # 묶은 뒤 gzip으로 압축
tar tvf backup.tar            # 안에 든 파일 목록 보기
tar xvf backup.tar            # 풀기
tar xzvf backup.tar.gz        # gzip 압축을 풀면서 아카이브 풀기
```

# Questions

- 2026-12-15: "tar는 왜 탄생한 것이고, tar에서 아카이브 할 때 zip을 하는 경우와 아닌 경우가 왜 존재해요? cvf, xvf 를 주로 사용하는데 cvf가 아카이브하고 xvf가 아카이브 해제인데 무엇의 줄임말이에요?"

# Related

- [Linux 터미널·셸과 CLI를 쓰는 이유](/linux-terminal-shell-cli.md) — 기본 명령어와 옵션 읽는 법
