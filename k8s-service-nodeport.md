---
type: Concept
title: Kubernetes NodePort Service의 요청 흐름
description: NodePort Service가 모든 노드에 같은 포트를 열어 외부 요청을 Pod로 보내는 흐름과, 다른 노드의 Pod로 갈 때 생기는 hop·SNAT, externalTrafficPolicy의 차이.
tags: [devops, kubernetes, networking]
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-11-16T08:01:00Z }
resource: /pages/k8s-service-nodeport.html
sources:
  - id: k8s-service
    resource: https://kubernetes.io/docs/concepts/services-networking/service/#type-nodeport
    title: "Kubernetes Service (type: NodePort)"
  - id: k8s-etp
    resource: https://kubernetes.io/docs/reference/networking/virtual-ips/#external-traffic-policy
    title: Kubernetes Virtual IPs and Service Proxies — External traffic policy
  - id: artifact
    resource: https://claude.ai/artifact/43SSbyteYDT1kCynvGiNKA
    title: NodePort 요청 흐름 (claude.ai artifact)
---

# Summary

NodePort는 모든 노드에 같은 포트를 열어 Service를 클러스터 밖에 노출하는 Service type이다. 요청을 받을 노드는 Kubernetes가 아니라 클러스터 밖의 클라이언트나 외부 로드밸런서가 정하고, 요청을 처리할 Pod는 kube-proxy 규칙이 정한다. 기본 정책인 `externalTrafficPolicy: Cluster`에서는 요청이 다른 노드의 Pod로 갈 수 있어서 hop과 SNAT이 하나씩 더 생기고, `Local`로 바꾸면 이 hop이 사라지는 대신 Pod가 없는 노드는 요청을 버린다.[^k8s-service][^k8s-etp]

# Details

## 요청 흐름

1. 외부 클라이언트가 `<노드 IP>:<nodePort>`로 요청을 보낸다.
2. 노드가 nodePort로 요청을 받는다. kube-proxy가 모든 노드에 같은 nodePort를 열어 둔다.
3. kube-proxy 규칙(iptables)이 EndpointSlice에서 Pod 하나를 고른다. iptables 모드에서는 무작위로 고른다.
4. kube-proxy 규칙이 목적지를 `<Pod IP>:<targetPort>`로 바꾼다(DNAT).
5. 요청이 고른 Pod로 간다. Pod가 다른 노드에 있으면 노드 사이 네트워크를 한 번 더 지난다.
6. 응답이 요청을 받은 노드를 거쳐 돌아가고, conntrack이 주소를 원래대로 되돌린다.

## 포트 세 개

| 필드 | 포트가 열리는 곳 | 설명 |
|---|---|---|
| `nodePort` | 모든 노드 | 외부 클라이언트가 접근하는 포트. 기본 범위는 30000-32767이고, 비워 두면 control plane이 고른다. |
| `port` | Service의 ClusterIP | 클러스터 안에서 접근하는 포트. NodePort Service도 ClusterIP를 함께 만든다. |
| `targetPort` | Pod | 컨테이너가 listen하는 포트. 비워 두면 `port` 값을 쓴다. |

범위는 kube-apiserver의 `--service-node-port-range` 플래그로 바꾼다.

## 선택은 두 번 일어난다

| 선택 | 누가 정하나 |
|---|---|
| 요청을 받을 노드 | 클러스터 밖. 클라이언트에 적은 노드 IP, 외부 로드밸런서, DNS 라운드로빈 |
| 요청을 처리할 Pod | 노드의 kube-proxy 규칙 |

NodePort는 포트를 열어 둘 뿐 노드끼리 요청을 나누지 않는다. 클라이언트에 노드 IP 하나만 적어 두면 그 노드가 중단될 때 요청이 실패한다. `type: LoadBalancer`는 클라우드 로드밸런서가 모든 노드의 nodePort를 대상으로 등록해 이 문제를 해결한다.

## 다른 노드의 Pod로 갈 때 생기는 hop과 SNAT

`externalTrafficPolicy: Cluster`에서 kube-proxy 규칙은 Pod가 어느 노드에 있는지 따지지 않는다. 요청을 받은 노드에 Pod가 있어도 다른 노드의 Pod가 뽑힐 수 있다.

이때 노드는 목적지만 바꾸지 않고 출발지도 자기 IP로 바꾼다(SNAT). SNAT을 하지 않으면 Pod가 외부 클라이언트에게 바로 응답하고, 클라이언트는 요청을 보낸 주소와 다른 곳에서 온 응답을 버린다. 그래서 요청과 응답 모두 처음 받은 노드를 지나고, 왕복 모두 hop이 하나씩 늘어난다.

| 비용 | 내용 |
|---|---|
| 지연 | 노드 사이 네트워크를 한 번 더 지난다. overlay CNI라면 캡슐화 비용도 붙는다. |
| 대역폭·요금 | 노드가 다른 AZ에 있으면 AZ 간 전송 요금이 나온다. |
| 출발지 IP 손실 | Pod는 외부 클라이언트 IP 대신 노드 IP를 본다. |

## externalTrafficPolicy

| 값 | 요청을 받는 Pod | 외부 클라이언트 IP | 단점 |
|---|---|---|---|
| `Cluster`(기본값) | 모든 노드의 Pod | SNAT 때문에 Pod가 볼 수 없다. | 노드 사이 hop이 하나 더 생길 수 있다. |
| `Local` | 요청을 받은 노드의 Pod | Pod가 그대로 본다. | Pod가 없는 노드는 요청을 버린다. 노드별 Pod 수가 다르면 부하가 쏠린다. |

`Local`을 쓰면 외부 로드밸런서가 `healthCheckNodePort`로 Pod가 있는 노드에만 요청을 보내게 해야 한다.

## 어떤 Service type을 고르나

| 조건 | 선택 |
|---|---|
| 개발 클러스터나 온프레미스에서 외부 접근이 필요하다 | NodePort |
| 클라우드에서 고정된 외부 IP 하나가 필요하다 | LoadBalancer |
| HTTP 호스트나 경로로 요청을 나눈다 | Ingress 또는 Gateway API |
| 클러스터 안에서만 접근한다 | ClusterIP |

노드 방화벽에서 30000-32767 범위 전체를 인터넷에 열면 모든 NodePort Service가 외부에 노출된다.

# Examples

```yaml
apiVersion: v1
kind: Service
metadata:
  name: web-nodeport
spec:
  type: NodePort
  selector:
    app: web
  ports:
    - protocol: TCP
      port: 80          # ClusterIP의 포트
      targetPort: 8080  # Pod의 포트
      nodePort: 30080   # 모든 노드의 포트
```

```bash
kubectl apply -f nodeport-svc.yaml
kubectl get svc web-nodeport      # PORT(S): 80:30080/TCP
kubectl get nodes -o wide         # 노드 IP 확인
curl http://<노드 IP>:30080
```

# Questions

- 2026-11-16: "Node1에서 관리하는 pod가 아닌 node3이 관리하는. Pod로도 갈 수 있는거에요? 그럼 hop이 하나 더 있지 않아요?"
- 2026-11-16: "네 여기서 nodeport가 node1로 가는 이미지인데 사실은 node1, 2, 3 어디로 갈지 모르는거죠??"
- 2026-11-16: "K8s의 Service Object 중에서 nodeport에 대해서 설명해주세요. ste100으로 맥락을 정리하며 canvas api로 애니메이션화 합니다"

# Related

- [NodePort 요청 흐름 애니메이션](/pages/k8s-service-nodeport.html): 요청이 노드 1로 들어와 노드 2의 Pod로 가는 6단계를 Canvas로 보여 주는 페이지
- [Kubernetes LoadBalancer Service](/k8s-service-loadbalancer.md): NodePort 앞에 클라우드 로드밸런서를 붙이는 후속 주제
- [Kubernetes Service ClusterIP](/k8s-service-clusterip.md): NodePort가 함께 만드는 바탕 개념

[^k8s-service]: Kubernetes Service (type: NodePort)
[^k8s-etp]: Kubernetes Virtual IPs and Service Proxies — External traffic policy
