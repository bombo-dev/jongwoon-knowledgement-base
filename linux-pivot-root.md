---
type: Concept
title: Linux pivot_root와 컨테이너 루트 파일시스템
description: pivot_root가 mount namespace의 루트 마운트를 new_root로 교체하고 이전 루트 마운트를 put_old로 옮기는 원리와, 컨테이너가 호스트 파일에 닿지 않게 만드는 호출 순서, chroot와의 차이.
tags: [devops, linux, container]
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-11T05:44:57Z }
resource: /pages/linux-pivot-root.html
sources:
  - id: man-pivot-root
    resource: https://man7.org/linux/man-pages/man2/pivot_root.2.html
    title: pivot_root(2), Linux man-pages
  - id: man-chroot
    resource: https://man7.org/linux/man-pages/man2/chroot.2.html
    title: chroot(2), Linux man-pages
  - id: man-unshare
    resource: https://man7.org/linux/man-pages/man2/unshare.2.html
    title: unshare(2), Linux man-pages
  - id: artifact
    resource: https://claude.ai/artifact/VRJHsYnUwfxSKhrFmbMPBC
    title: pivot_root 동작 원리 (claude.ai artifact)
---

# Summary

`pivot_root`는 mount namespace의 루트 마운트를 바꾸는 Linux system call이다. 호출 한 번에 커널은 이전 루트 마운트를 `put_old`로 옮기고, `new_root`에 있는 마운트를 `/`에 놓는다.[^man-pivot-root] 호출 직후에는 호스트의 파일이 `put_old` 아래에 그대로 보이므로, `umount2(put_old, MNT_DETACH)`까지 해야 컨테이너가 호스트 파일에 닿는 경로가 없어진다.

# Details

## 시그니처와 권한

```c
int pivot_root(const char *new_root, const char *put_old);
```

- 호출 프로세스에 mount namespace를 소유한 user namespace의 `CAP_SYS_ADMIN`이 있어야 한다.
- glibc에 wrapper가 없어서 `syscall(SYS_pivot_root, new_root, put_old)`로 호출한다.[^man-pivot-root]

## 다른 프로세스에 주는 영향

같은 mount namespace에서 루트 디렉터리나 현재 작업 디렉터리가 이전 루트 디렉터리인 프로세스는 모두 `new_root`를 가리키게 바뀐다. 커널 스레드가 이전 루트 마운트를 붙잡고 있지 않게 하려는 동작이다. 호출 프로세스의 현재 작업 디렉터리가 이전 루트 디렉터리 자체가 아니면 바뀌지 않으므로, 호출 뒤에 `chdir("/")`를 해야 한다.[^man-pivot-root]

## 컨테이너 루트를 만드는 순서

| 단계 | system call | 이유 |
|---|---|---|
| 1 | `unshare(CLONE_NEWNS)` | 새 mount namespace를 만들어 호스트의 마운트 트리를 바꾸지 않게 한다.[^man-unshare] |
| 2 | `mount(NULL, "/", NULL, MS_REC \| MS_PRIVATE, NULL)` | `MS_SHARED`면 변경이 호스트로 전파되고 `pivot_root`도 `EINVAL`로 실패한다. |
| 3 | `mount(new_root, new_root, NULL, MS_BIND, NULL)` | `new_root`는 마운트 지점이어야 한다. |
| 4 | `mkdir(put_old)` | 이전 루트 마운트를 붙일 자리를 `new_root` 안에 만든다. |
| 5 | `pivot_root(new_root, put_old)` | 루트 마운트를 교체한다. 호스트 파일은 아직 `put_old` 아래에 보인다. |
| 6 | `chdir("/")` | 현재 작업 디렉터리를 `new_root` 마운트로 옮긴다. |
| 7 | `umount2(put_old, MNT_DETACH)` | 이전 루트 마운트를 분리해 호스트 파일로 가는 경로를 없앤다. |
| 8 | `rmdir(put_old)` | 빈 디렉터리를 지운다. |
| 9 | `execv(...)` | 컨테이너 프로그램을 실행한다. |

man page의 예제 프로그램은 1단계를 `clone(..., CLONE_NEWNS | SIGCHLD, ...)`로 자식 프로세스에서 한다. 나머지 순서는 같다.[^man-pivot-root]

## chroot와의 차이

| 항목 | chroot | pivot_root |
|---|---|---|
| 바꾸는 대상 | 프로세스의 루트 디렉터리 | mount namespace의 루트 마운트 |
| 이전 루트 마운트 | `/`에 그대로 있다 | `put_old`로 옮겨지고, 분리할 수 있다 |
| 필요한 권한 | `CAP_SYS_CHROOT` | `CAP_SYS_ADMIN` |
| 탈출 | 권한이 있으면 `chroot`를 다시 호출해 나갈 수 있다 | 이전 루트 마운트를 분리하면 `..`로 갈 호스트 경로가 없다 |

`chroot`는 경로를 해석하는 출발점 하나만 바꾸며, man page도 보안 목적으로 쓰지 말라고 한다.[^man-chroot] 두 방식 모두 열린 file descriptor는 닫지 않는다. 호스트 파일을 가리키는 fd를 컨테이너 프로그램에 넘기면 경로 없이도 접근할 수 있다.

## 실패 조건

| 조건 | errno |
|---|---|
| `new_root`나 `put_old`가 현재 루트 마운트에 있다 | `EBUSY` |
| `new_root`가 마운트 지점이 아니다 | `EINVAL` |
| `put_old`가 `new_root` 아래에 없다 | `EINVAL` |
| `new_root`의 마운트나 부모 마운트, 또는 마운트 지점인 `put_old`가 `MS_SHARED`이다 | `EINVAL` |
| 이전 `chroot` 때문에 현재 루트 디렉터리가 마운트 지점이 아니다 | `EINVAL` |
| 현재 루트가 rootfs(initramfs)에 있다. 이때는 `switch_root`를 쓴다 | `EINVAL` |
| `new_root`나 `put_old`가 디렉터리가 아니다 | `ENOTDIR` |
| `CAP_SYS_ADMIN`이 없다 | `EPERM` |

# Examples

`new_root`와 `put_old`에 같은 디렉터리를 넘기면 `mkdir`와 `rmdir`가 필요 없다.[^man-pivot-root]

```c
chdir(new_root);
syscall(SYS_pivot_root, ".", ".");
umount2(".", MNT_DETACH);
```

커널이 `/`에서 이전 루트 마운트를 `new_root` 마운트 위에 쌓고, `umount2`가 맨 위의 이전 루트 마운트를 떼어 낸다.

# Questions

- 2026-12-10: "pivot root에 대해서 설명해주세요. /ste100 으로 정리해주시고 필요하다면 애니메이션으로 html로 만들어주세요."

# Related

- [Kubernetes NodePort Service의 요청 흐름](/k8s-service-nodeport.md): 같은 컨테이너 런타임 위에서 동작하는 네트워크 쪽 주제
- [Linux namespace와 cgroup](/linux-namespace-cgroup.md): mount namespace를 포함한 바탕 개념(아직 쓰지 않음)
- [애니메이션 페이지](/pages/linux-pivot-root.html): 마운트 트리가 바뀌는 10단계

[^man-pivot-root]: pivot_root(2), Linux man-pages
[^man-chroot]: chroot(2), Linux man-pages
[^man-unshare]: unshare(2), Linux man-pages
