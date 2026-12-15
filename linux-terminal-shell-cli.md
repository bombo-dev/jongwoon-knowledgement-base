---
type: Concept
title: Linux 터미널·셸과 CLI를 쓰는 이유
description: 터미널(에뮬레이터)과 셸(bash·zsh)의 차이, Linux에서 GUI보다 CLI를 쓰는 이유, 명령의 재사용·자동화 도구와 먼저 익힐 기본 명령어.
tags: [devops, linux, shell]
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-15T12:23:22Z }
sources:
  - id: bash-manual
    resource: https://www.gnu.org/software/bash/manual/bash.html
    title: GNU Bash Reference Manual
---

# Summary

터미널은 글자를 입력받고 결과를 보여 주는 창이고, 셸은 그 글자를 명령으로 해석해 커널에 요청하는 프로그램이다. Linux에서 CLI를 주로 쓰는 이유는 서버에 GUI가 없고 원격 접속(SSH)으로는 텍스트만 오가기 때문이다. 명령은 텍스트로 남으므로 다시 쓰고, 이어 붙이고, 스크립트로 묶어 자동화할 수 있다.

# Details

## 터미널과 셸은 다른 프로그램이다

- 터미널(터미널 에뮬레이터)은 키보드 입력을 받고 출력을 화면에 그리는 창이다. 예: macOS Terminal, iTerm2, GNOME Terminal.
- 셸(shell)은 입력한 명령을 해석해 프로그램을 실행하고 운영체제에 요청하는 명령 해석기다. 예: bash, zsh.[^bash-manual]
- 흐름은 `터미널 → 셸 → 커널`이다. "운영체제와 상호작용한다"는 설명은 셸 쪽에 더 가깝다.

## "에뮬레이터"라고 부르는 이유

예전에는 키보드와 화면만 달린 물리 단말기(VT100 등)를 큰 컴퓨터에 연결해 썼다. 지금의 터미널은 그 장치를 소프트웨어로 흉내 낸 것이라 터미널 에뮬레이터라고 부른다.

## Linux에서 CLI를 주로 쓰는 이유

- 서버에는 보통 GUI가 설치되어 있지 않다. GUI가 없으면 메모리와 CPU를 덜 쓴다.
- 원격 서버에는 SSH로 접속하는데, SSH로 오가는 것은 텍스트다.
- Linux는 설정, 프로세스, 장치 정보까지 파일로 드러낸다("모든 것은 파일이다"). 예: `/proc`, `/dev`, `/etc`. 그래서 터미널만으로 OS 기능을 거의 다 다룰 수 있다. "모든 기능"이라기보다 "거의 모든 기능"이 정확하다.

## 명령은 재사용과 자동화가 된다

- `history`와 `Ctrl+R`로 예전에 쓴 명령을 다시 찾는다.
- `|`(파이프)는 한 명령의 출력을 다음 명령의 입력으로 넘겨 작은 명령을 이어 붙인다.
- 셸 스크립트(`.sh`)는 여러 명령을 파일로 저장해 한 번에 실행한다.
- `cron`은 정해진 시간에 명령을 자동으로 실행한다.

# Examples

먼저 익히면 좋은 명령어다.

| 분류 | 명령어 |
|---|---|
| 위치·이동 | `pwd`, `ls -al`, `cd` |
| 파일 다루기 | `cp`, `mv`, `rm`, `mkdir`, `touch` |
| 내용 보기 | `cat`, `less`, `head`, `tail -f` |
| 찾기 | `find`, `grep` |
| 권한 | `chmod`, `chown`, `sudo` |
| 프로세스 | `ps aux`, `top`, `kill` |
| 도움말 | `man 명령어`, `명령어 --help` |

`man`부터 익혀 두면 나머지 명령은 필요할 때 찾아 쓸 수 있다.

```bash
# 파이프로 명령 잇기: 로그에서 ERROR 줄만 골라 개수 세기
grep ERROR app.log | wc -l

# 예전에 쓴 명령 찾기
history | grep ssh
```

# Questions

- 2026-12-15: "terminal은 운영체제와 상호작용하는 프로그램이에요. 터미널은 실제 터미널과 유사합니다. … linux는 가볍게 구성하기에 GUI보다 CLI를 더 사용하도록 한다. 터미널만 잘 사용해도 OS의 모든 기능을 사용 할 수 있다. 명령어로 작업한다는 것은 언제든지 재사용이 가능하다는 것이고, 이를 자동화에 사용 할 수 있다." (학습 메모를 공유하고 확인받음, 일부 요약)

# Related

- [Linux pivot_root와 컨테이너 루트 파일시스템](/linux-pivot-root.md) — 셸 명령으로 커널 기능(mount namespace)을 다루는 예

[^bash-manual]: GNU Bash Reference Manual
