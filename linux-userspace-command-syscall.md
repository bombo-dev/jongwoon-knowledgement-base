---
type: Concept
title: Linux 명령어와 커널 - 사용자 공간 프로그램과 시스템 콜
description: taskset·sar 같은 명령어가 커널이 아니라 별도 패키지의 사용자 공간 프로그램이라는 점과, 명령어 프로세스가 시스템 콜로 커널에 직접 요청하는 흐름, sar의 뜻.
tags: [devops, linux, kernel]
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-20T02:37:45Z }
sources:
  - id: man-taskset
    resource: https://man7.org/linux/man-pages/man1/taskset.1.html
    title: taskset(1) - Linux manual page
  - id: man-sar
    resource: https://man7.org/linux/man-pages/man1/sar.1.html
    title: sar(1) - Linux manual page
  - id: man-syscalls
    resource: https://man7.org/linux/man-pages/man2/syscalls.2.html
    title: syscalls(2) - Linux manual page
---

# Summary

`taskset`, `sar` 같은 명령어는 커널이 제공하는 기능이 아니라 util-linux, sysstat 같은 별도 패키지에 들어 있는 평범한 사용자 공간 프로그램이다. 배포판이 이 프로그램들을 커널과 함께 설치해 주기 때문에 "OS가 명령어를 제공한다"고 느낄 뿐이다. 명령어를 실행하면 그 프로세스가 사용자 모드에서 돌다가 필요할 때 직접 시스템 콜을 호출하고, 그 순간 CPU가 커널 모드로 바뀌어 커널이 요청을 처리한다.

# Details

## sar의 뜻

`sar`는 System Activity Reporter의 줄임말이다. sysstat 패키지에 들어 있고, CPU·메모리·I/O 같은 시스템 활동을 모아 보여 준다. man 페이지는 "Collect, report, or save system activity information"이라고 설명한다.[^man-sar]

## taskset과 tasklet은 다르다

이름이 비슷하지만 전혀 다른 것이다.

| 이름 | 무엇인가 | 누가 쓰나 |
|---|---|---|
| `taskset` | 프로세스를 어느 CPU에서 돌릴지(CPU affinity) 정하는 명령어. util-linux 패키지[^man-taskset] | 사용자 |
| tasklet | 인터럽트 처리 중 뒤로 미룬 작업(bottom half)을 실행하는 커널 내부 장치 | 커널 코드 |

## "OS"가 가리키는 범위

"OS가 명령어를 제공한다"는 말은 OS를 배포판까지 넓게 보면 맞고, 커널만 보면 틀리다.

| 구분 | 무엇인가 | 예 |
|---|---|---|
| 커널 | 하드웨어를 관리하고 시스템 콜을 받아 처리하는 프로그램 | Linux 커널 |
| 사용자 공간 프로그램 | 커널 위에서 도는 평범한 프로그램. `/usr/bin` 등에 실행 파일로 있다 | `taskset`, `sar`, `ls`, `bash` |
| 배포판(넓은 의미의 OS) | 커널과 사용자 공간 프로그램을 묶어 설치해 주는 것 | Ubuntu, RHEL |

## 커널에 요청하는 주체

명령어는 사용자 모드에서 실행된다. 하지만 "OS 프로그램이 커널에 대신 질의한다"는 그림은 틀렸다.

- 명령어 프로세스가 **직접** 시스템 콜을 호출한다.[^man-syscalls]
- 시스템 콜이 호출되면 CPU가 커널 모드로 바뀌고 커널이 요청을 처리한 뒤 사용자 모드로 돌아온다.
- 중간에서 대신 요청해 주는 "OS 프로그램"은 없다. 셸(bash)도 명령어를 실행해 주는 사용자 프로그램일 뿐이다.

```
taskset -c 0 ./app
   │ (사용자 모드)
   └─ sched_setaffinity() 시스템 콜 ──▶ [커널 모드] 스케줄러가 CPU 0에만 배정
sar
   └─ /proc/stat 등을 read() 시스템 콜로 읽음 ──▶ [커널] 통계 값을 돌려줌
```

# Examples

`strace`로 명령어 프로세스가 직접 시스템 콜을 부르는 모습을 볼 수 있다(Linux에서만 된다).

```bash
# taskset이 sched_setaffinity 시스템 콜을 직접 호출하는지 확인
strace -e trace=sched_setaffinity taskset -c 0 true

# 명령어가 어느 패키지에 들어 있는지 확인 (Debian/Ubuntu)
dpkg -S "$(command -v taskset)"   # util-linux
dpkg -S "$(command -v sar)"       # sysstat
```

# Questions

- 2026-12-20: "아 참고로 tasklet이 아닌 taskset 입니다."
- 2026-12-20: "이 OS에서 제공하는 명령어도 user scope에서 수행 할 수 있는 명령어이고 요청하면 결국 kernel에 OS가 직접 질의하는거죠?"
- 2026-12-20: "OS는 tasklet 명령어를 제공하는데 OS도 하나의 프로그램이어서 해당 소프트웨어에서 여러가지 명령어를 제공해주는 것이지요?"
- 2026-12-20: "먼저 sar 명령어가 무엇의 약자인지 확인합니다. System Activity Reporter 였던 것 같아요."

# Related

- [Linux 터미널·셸과 CLI를 쓰는 이유](/linux-terminal-shell-cli.md) — 셸도 사용자 공간 프로그램이라는 바탕 개념
- [Linux 시스템 콜과 사용자 모드·커널 모드](/linux-syscall-user-kernel-mode.md) — 모드 전환을 더 깊게 다룰 후속 주제
