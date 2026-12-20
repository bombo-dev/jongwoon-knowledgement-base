---
type: Concept
title: Linux ps aux 옵션과 BSD·System V 옵션 방식
description: ps aux의 a·u·x가 각각 뜻하는 것과 제어 터미널이 없는 데몬을 x로 보는 이유, ps -ef와의 차이, Unix가 BSD와 System V로 갈라져 옵션 방식이 달라진 역사, Linux ps가 세 가지 방식을 모두 받는 이유와 macOS 명령어가 BSD 판인 점.
tags: [devops, linux, shell]
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-20T02:48:43Z }
sources:
  - id: man-ps
    resource: https://man7.org/linux/man-pages/man1/ps.1.html
    title: ps(1) - Linux manual page
---

# Summary

`ps aux`의 `aux`는 한 단어가 아니라 `a`(모든 사용자), `u`(사용자 중심 형식), `x`(제어 터미널 없는 프로세스 포함) 세 옵션을 붙여 쓴 것이다. 데몬처럼 제어 터미널과 연결을 끊은 프로세스는 `x`를 붙여야 보인다. 앞에 `-`가 없는 것은 BSD 방식 옵션이기 때문이다. Unix가 BSD와 System V로 갈라지면서 같은 명령어의 옵션 방식이 달라졌고, Linux의 `ps`는 양쪽 사용자를 위해 UNIX(`-ef`), BSD(`aux`), GNU(`--sort`) 세 방식을 모두 받는다.

# Details

## aux 각 글자의 뜻

| 글자 | 뜻 | 하는 일 |
|---|---|---|
| `a` | all users | 다른 사용자의 프로세스도 보여 준다. 이 옵션만으로는 터미널에 붙은 프로세스까지만 나온다 |
| `u` | user-oriented format | USER, %CPU, %MEM, VSZ, RSS, START 같은 열을 붙인다 |
| `x` | 터미널 없는 것 포함 | 제어 터미널(TTY)이 없는 프로세스(데몬 등)도 보여 준다 |

셋을 합치면 모든 사용자의, 터미널이 있든 없든 모든 프로세스를 사용자 중심 형식으로 보여 준다.[^man-ps]

## 제어 터미널과 x 옵션

프로세스에 제어 터미널이 꼭 있어야 하는 것은 아니다. 제어 터미널은 "누군가 프로세스를 제어한다"는 뜻이 아니라, 프로세스가 속한 세션에 연결된 터미널 장치(`/dev/pts/0` 등)를 말한다. 터미널 입력과 아래 신호는 이 연결로 프로세스에 전달된다.

| 터미널에서 일어나는 일 | 프로세스에 전달되는 신호 |
|---|---|
| `Ctrl+C` | SIGINT (중단) |
| `Ctrl+Z` | SIGTSTP (일시 정지) |
| 터미널 창을 닫거나 SSH가 끊김 | SIGHUP (보통 종료) |

데몬은 SSH가 끊길 때 SIGHUP을 받아 함께 종료되면 안 되므로, 시작할 때 `setsid()`로 새 세션을 만들어 제어 터미널과의 연결을 일부러 끊는다. 요즘은 systemd가 처음부터 터미널 없이 띄운다. `ps aux` 결과에서 TTY 열이 `?`인 프로세스가 제어 터미널이 없는 프로세스이고, `[kthreadd]` 같은 커널 스레드도 여기에 속한다. `x` 옵션이 없으면 이런 프로세스는 보이지 않는다.

```
USER  PID  ... TTY    STAT COMMAND
root    1  ... ?      Ss   /sbin/init
root  812  ... ?      Ss   sshd: /usr/sbin/sshd -D      ← 데몬
root    2  ... ?      S    [kthreadd]                   ← 커널 스레드
user 3021  ... pts/0  Ss   -zsh                         ← 내 터미널의 셸
```

"백그라운드에서 돈다"와 "제어 터미널이 없다"는 같은 뜻이 아니다.

| | 제어 터미널 | 터미널을 닫으면 |
|---|---|---|
| `sleep 100 &` (셸의 백그라운드 작업) | 있음 (`pts/0`) | 보통 함께 종료됨 |
| 데몬 (sshd, nginx) | 없음 (`?`) | 영향 없음 |

`&`로 띄운 작업은 화면 앞에 나와 있지 않을 뿐 여전히 터미널에 붙어 있어서, `x` 없이 `ps a`로도 보인다. 데몬은 백그라운드에서 돌면서 제어 터미널도 없는 경우다.

## ps -ef와의 차이

`ps -ef`는 같은 일을 하는 UNIX(System V) 방식이다. `-e`는 every(전체 프로세스), `-f`는 full format이다. 보여 주는 열이 다르다. `-ef`는 부모 PID(PPID)를 보여 주고, `aux`는 CPU·메모리 사용률을 보여 준다.

`ps -aux`처럼 `-`를 붙이면 엄밀히는 "사용자 x의 프로세스"라는 뜻이 된다. procps가 `aux`로 고쳐 해석해 주지만, 경고가 나오거나 `x`라는 사용자가 있으면 다르게 동작할 수 있다.[^man-ps]

## BSD와 System V

1970년대 AT&T 벨 연구소에서 만든 Unix에서 BSD와 System V가 갈라져 나왔다.

```
              AT&T Unix (1970년대, 벨 연구소)
               /                        \
   BSD (UC 버클리)                  System V (AT&T 상용판)
   → FreeBSD, OpenBSD,             → Solaris, AIX, HP-UX
     macOS(일부)
```

- BSD(Berkeley Software Distribution): UC 버클리가 AT&T Unix에 기능을 더해 배포한 판이다. TCP/IP 네트워크 스택, vi, csh가 여기서 나왔다.
- System V: AT&T가 상용으로 판 Unix다.

두 진영이 같은 명령어를 따로 만들면서 옵션 방식이 달라졌다.

## Linux ps가 세 방식을 모두 받는 이유

Linux는 어느 쪽 Unix 코드에서 나온 것도 아니고, 처음부터 새로 만든 Unix 비슷한 OS다. 그래서 양쪽 사용자를 다 받아 주려고 Linux의 `ps`(procps 패키지)는 세 방식을 모두 받는다.[^man-ps]

| 방식 | 모양 | 예 |
|---|---|---|
| UNIX(System V) | `-`를 붙임 | `ps -ef` |
| BSD | `-` 없이 붙여 씀 | `ps aux` |
| GNU | `--`와 긴 이름 | `ps --sort=-%mem` |

## macOS와의 관계

macOS는 FreeBSD 코드를 많이 가져왔다. 그래서 Mac 터미널의 `ps`, `ls`, `sed`는 BSD 판이고, Linux는 GNU 판을 쓴다. 같은 명령어라도 Mac과 Linux에서 옵션이 조금씩 다른 이유다. 예를 들어 `sed -i`는 Mac에서 `sed -i ''`처럼 써야 한다.

# Examples

```bash
ps          # 지금 터미널에서 내가 띄운 프로세스만
ps a        # + 다른 사용자의 프로세스 (터미널 있는 것만)
ps ax       # + 터미널 없는 데몬까지 → 전체 프로세스
ps aux      # + USER, %CPU, %MEM 같은 열

ps -ef                       # System V 방식, PPID 포함
ps aux --sort=-%mem | head   # BSD + GNU 방식 섞기: 메모리 많이 쓰는 순
```

# Questions

- 2026-12-20: "x에 제어터미널이 없는 프로세스도 보여준다고 되어있는데 프로세스는 꼭 누군가가 제어해야하나요? 그렇지 않다고 보는데 그렇지 않다보니 백그라운드에서 돌고 있는 데몬 프로세스도 보여준다는 것이지요?"
- 2026-12-20: "BSD 방식은 뭐에요?"
- 2026-12-20: "모든 프로세스를 확인하는 ps aux 명령어에서 aux는 무엇을 의미하나요?"

# Related

- [Linux 명령어와 커널 - 사용자 공간 프로그램과 시스템 콜](/linux-userspace-command-syscall.md) — `ps`도 `/proc`을 읽어 커널 정보를 가져오는 사용자 공간 프로그램이라는 바탕 개념
- [Linux 터미널·셸과 CLI를 쓰는 이유](/linux-terminal-shell-cli.md) — 옵션 읽는 법(`cp -r`, `grep -A`)을 다룬 문서
