#!/usr/bin/env python3
"""OKF v0.2 적합성 + 이 저장소 규칙 검사기 (표준 라이브러리만 사용).

사용: python3 scripts/okf_check.py [저장소 루트]
위반이 있으면 목록을 출력하고 종료 코드 1을 돌려준다.
"""
import re
import sys
from pathlib import Path

RESERVED = {"index.md", "log.md"}
SKIP_DIRS = {".git", ".github", "node_modules", "dist"}
NON_CONCEPT_DIRS = {"pages", "references", "scripts", "viewer"}
DOMAIN_TAGS = {"devops", "backend", "frontend", "general", "meta"}
STATUSES = {"draft", "stable", "deprecated"}
TYPES = {"Concept", "How-to", "Comparison", "Troubleshooting", "Guide"}
REQUIRED_SECTIONS = ("# Summary", "# Questions")
SECTION_EXEMPT_TYPES = {"Guide"}

KEY_RE = re.compile(r"^([A-Za-z_][\w-]*):\s*(.*)$")
FENCE_RE = re.compile(r"^(```|~~~)")
INLINE_CODE_RE = re.compile(r"`[^`\n]*`")
FOOTNOTE_USE_RE = re.compile(r"\[\^([^\]\s]+)\](?!:)")
SOURCE_ID_RE = re.compile(r"^\s*-?\s*id:\s*['\"]?([^'\"\s#]+)")
DATE_HEADING_RE = re.compile(r"^## (.+)$")
ISO_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def split_frontmatter(text):
    """(frontmatter 줄 목록, 본문) 또는 frontmatter가 없으면 (None, text)."""
    lines = text.split("\n")
    if not lines or lines[0].strip() != "---":
        return None, text
    for i in range(1, len(lines)):
        if lines[i].strip() == "---":
            return lines[1:i], "\n".join(lines[i + 1:])
    return None, text


def top_level_keys(fm_lines):
    keys = {}
    for line in fm_lines:
        if line.startswith((" ", "\t", "#")) or not line.strip():
            continue
        m = KEY_RE.match(line)
        if m:
            keys[m.group(1)] = m.group(2).strip()
    return keys


def strip_fences(body):
    out, in_fence = [], False
    for line in body.split("\n"):
        if FENCE_RE.match(line.strip()):
            in_fence = not in_fence
            continue
        if not in_fence:
            out.append(line)
    return "\n".join(out)


def parse_inline_list(value):
    value = value.strip()
    if not (value.startswith("[") and value.endswith("]")):
        return None
    return [v.strip().strip("'\"") for v in value[1:-1].split(",") if v.strip()]


def is_concept(path, root):
    rel = path.relative_to(root)
    if any(part in SKIP_DIRS for part in rel.parts):
        return False
    return path.name not in RESERVED


def check_concept(path, root, errors):
    rel = path.relative_to(root).as_posix()
    if rel.endswith((".taste.md", ".taste-notes.md")):
        errors.append(f"{rel}: 윤문 부산물이다. 저장소에서 지운다")
        return None
    if rel.split("/")[0] in NON_CONCEPT_DIRS:
        errors.append(f"{rel}: {rel.split('/')[0]}/ 아래에는 .md를 두지 않는다")
        return None
    text = path.read_text(encoding="utf-8")
    fm, body = split_frontmatter(text)
    if fm is None:
        errors.append(f"{rel}: frontmatter가 없다 (OKF §11-1)")
        return None
    keys = top_level_keys(fm)
    ctype = keys.get("type", "").strip("'\"")
    if not ctype:
        errors.append(f"{rel}: type이 비어 있다 (OKF §11-2)")
    elif ctype not in TYPES:
        errors.append(f"{rel}: type '{ctype}'은 README의 type 목록에 없다")
    for k in ("description", "tags", "status", "generated"):
        if not keys.get(k) and not any(l.startswith(f"{k}:") for l in fm):
            errors.append(f"{rel}: {k}가 없다")
    tags = parse_inline_list(keys.get("tags", ""))
    if tags is not None and (not tags or tags[0] not in DOMAIN_TAGS):
        errors.append(f"{rel}: 첫 태그는 분야 태그({', '.join(sorted(DOMAIN_TAGS))})여야 한다")
    status = keys.get("status", "")
    if status and status not in STATUSES:
        errors.append(f"{rel}: status '{status}'는 draft·stable·deprecated 중 하나여야 한다")

    plain = strip_fences(body)
    if ctype not in SECTION_EXEMPT_TYPES:
        for sec in REQUIRED_SECTIONS:
            if not re.search(rf"^{re.escape(sec)}\s*$", plain, re.M):
                errors.append(f"{rel}: 본문에 '{sec}' 섹션이 없다")

    source_ids = {m.group(1) for l in fm if (m := SOURCE_ID_RE.match(l))}
    no_code = INLINE_CODE_RE.sub("", plain)
    for label in sorted(set(FOOTNOTE_USE_RE.findall(no_code))):
        if label not in source_ids:
            errors.append(f"{rel}: 각주 [^{label}]에 맞는 sources[].id가 없다")
    return keys.get("resource", "").strip("'\""), plain


def check_index(root, concepts, errors):
    index = root / "index.md"
    if not index.exists():
        errors.append("index.md가 없다")
        return
    fm, body = split_frontmatter(index.read_text(encoding="utf-8"))
    if fm is not None:
        extra = set(top_level_keys(fm)) - {"okf_version"}
        if extra:
            errors.append(f"index.md: frontmatter에는 okf_version만 둔다 (있는 키: {', '.join(sorted(extra))})")
    for c in concepts:
        rel = c.relative_to(root).as_posix()
        if f"(/{rel})" not in body:
            errors.append(f"index.md: {rel}이 등록되어 있지 않다")


def check_log(root, errors):
    log = root / "log.md"
    if not log.exists():
        return
    dates = []
    for line in strip_fences(log.read_text(encoding="utf-8")).split("\n"):
        m = DATE_HEADING_RE.match(line)
        if m:
            d = m.group(1).strip()
            if not ISO_DATE_RE.match(d):
                errors.append(f"log.md: 날짜 제목 '{d}'는 YYYY-MM-DD 형식이어야 한다")
            else:
                dates.append(d)
    if dates != sorted(dates, reverse=True):
        errors.append("log.md: 날짜는 최신순이어야 한다")


def check_pages(root, linked, errors):
    pages = root / "pages"
    if not pages.exists():
        return
    for html in sorted(pages.rglob("*.html")):
        rel = "/" + html.relative_to(root).as_posix()
        if rel not in linked:
            errors.append(f"{rel[1:]}: 어느 주제 파일에서도 연결되지 않았다 (resource 또는 링크)")


def main():
    root = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
    errors = []
    concepts = sorted(p for p in root.rglob("*.md") if is_concept(p, root))
    linked = set()
    for c in concepts:
        result = check_concept(c, root, errors)
        if result is None:
            continue
        resource, plain = result
        if resource:
            linked.add(resource if resource.startswith("/") else "/" + resource)
        linked.update(re.findall(r"\]\((/pages/[^)\s]+)\)", plain))
    valid_concepts = [c for c in concepts
                      if c.relative_to(root).parts[0] not in NON_CONCEPT_DIRS
                      and not c.name.endswith((".taste.md", ".taste-notes.md"))]
    check_index(root, valid_concepts, errors)
    check_log(root, errors)
    check_pages(root, linked, errors)

    if errors:
        print(f"okf_check: 위반 {len(errors)}건")
        for e in errors:
            print(f"  - {e}")
        return 1
    print(f"okf_check: 통과 (주제 파일 {len(valid_concepts)}개)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
