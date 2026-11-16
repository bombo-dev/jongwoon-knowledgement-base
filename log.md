# Update Log

## 2026-11-16
* **Creation**: [Kubernetes NodePort Service의 요청 흐름](/k8s-service-nodeport.md) — "K8s의 Service Object 중에서 nodeport에 대해서 설명해주세요" 외 후속 질문 2개(노드 선택 주체, 다른 노드 Pod로 가는 hop). STE100 애니메이션 페이지를 `pages/k8s-service-nodeport.html`로 넣었다.

## 2026-11-13
* **Creation**: [OKF 지식 번들과 Concept](/okf-knowledge-bundle.md) — "OKF 에서는 어떻게 처리하고 있나요?"
* **Creation**: [지식 기록 파이프라인](/kb-record-pipeline.md) — 기록·윤문 파이프라인 단계를 HTML로 정리해 달라는 요청. 계획 페이지를 `pages/kb-record-pipeline.html`로 넣었다.
* **Update**: `okf-check` 워크플로가 자동 머지 뒤 `kb/` 브랜치를 지우도록 했다. GITHUB_TOKEN 머지에는 저장소의 자동 삭제 설정이 동작하지 않는다.
* **Update**: [작성 지침](/README.md)에 HTML 산출물(`pages/`), 윤문(slop-rewrite·토스 문체), PR·자동 머지 규칙을 추가했다. 검사 스크립트 `scripts/okf_check.py`와 `okf-check` 워크플로를 만들었다.
* **Verification**: [작성 지침](/README.md) — 직접 읽고 확인, stable로 전환
* **Initialization**: 저장소를 만들고 [작성 지침](/README.md)을 정했다.
