import type { CourseModule } from '../../types/k8s';

export const part2Modules: CourseModule[] = [
  {
    id: 'networking',
    number: '04',
    title: 'Networking & Services',
    level: 'Intermediate',
    accentColor: '#0284C7',
    summary: 'Flat Pod-to-Pod CNI networking, CoreDNS service discovery, ClusterIP/NodePort/LoadBalancer, and Zero-Trust NetworkPolicies.',
    lessons: [
      {
        id: 'pod-networking-cni-dns',
        moduleId: 'networking',
        title: 'Pod Networking, CNI & CoreDNS',
        subtitle: 'How every Pod gets a routable cluster IP without NAT and finds siblings by DNS name.',
        durationMin: 10,
        level: 'Intermediate',
        ckaDomain: 'Services & Networking',
        objectives: [
          'The 3 fundamental Kubernetes networking rules (no NAT between Pods)',
          'How CNI plugins (Calico, Cilium, Flannel) connect Pod veth pairs across nodes',
          'How CoreDNS resolves short names via /etc/resolv.conf search domains',
        ],
        steps: [
          {
            id: 1,
            shortTitle: 'CNI Flat Mesh',
            title: 'Every Pod gets its own routable IP across nodes',
            category: 'Architecture',
            paragraphs: [
              'Kubernetes enforces a flat network model: any Pod on Worker 1 can talk directly to any Pod on Worker 2 using its IP address without port mapping or NAT.',
              'The CNI (Container Network Interface) plugin — such as Cilium (eBPF) or Calico (BGP/VXLAN) — creates a virtual ethernet cable (veth) into each Pod namespace and programs node routes across the cluster CIDR.',
            ],
            keyIdea: 'No port collisions between Pods: two Nginx Pods on the same node both bind :80 because each Pod owns an isolated Linux network namespace and unique IP.',
            command: 'kubectl get pods -A -o wide',
            metrics: [
              { label: 'Pod CIDR', value: '10.244.0.0/16' },
              { label: 'Pod-to-Pod', value: 'Zero NAT', tone: 'good' },
              { label: 'CNI Plugins', value: 'Cilium / Calico' },
              { label: 'Datapath', value: 'eBPF / BGP / VXLAN' },
            ],
            nodes: [
              { id: 'p1', label: 'Web Pod (W1)', sublabel: '10.244.1.12', kind: 'pod', x: 165, y: 215, status: 'healthy' },
              { id: 'cni', label: 'CNI Overlay / eBPF', sublabel: 'Cilium / Calico', kind: 'service', x: 410, y: 215, status: 'active', annotation: 'Direct L3 Route' },
              { id: 'p2', label: 'Orders Pod (W2)', sublabel: '10.244.2.45', kind: 'pod', x: 655, y: 215, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'p1', to: 'cni', kind: 'request', label: 'veth0', animated: true },
              { id: 'e2', from: 'cni', to: 'p2', kind: 'request', label: 'Direct IP', animated: true },
            ],
          },
          {
            id: 2,
            shortTitle: 'CoreDNS Lookup',
            title: 'How curl http://orders resolves inside a Pod',
            category: 'Traffic',
            paragraphs: [
              'kubelet writes /etc/resolv.conf inside every container pointing nameserver to CoreDNS (typically 10.96.0.10) with search domains like default.svc.cluster.local.',
              'When your app calls http://orders, DNS expands it to orders.default.svc.cluster.local and CoreDNS immediately answers with the stable ClusterIP 10.96.18.22.',
            ],
            command: 'kubectl run tmp --rm -it --image=busybox -- nslookup orders.default.svc.cluster.local',
            metrics: [
              { label: 'CoreDNS IP', value: '10.96.0.10:53', tone: 'good' },
              { label: 'Search Path', value: '<ns>.svc.cluster.local' },
              { label: 'A Record', value: '10.96.18.22', tone: 'good' },
              { label: 'ndots', value: '5 (default)' },
            ],
            nodes: [
              { id: 'p1', label: 'Web Pod', sublabel: 'lookup: orders', kind: 'pod', x: 155, y: 215, status: 'active' },
              { id: 'dns', label: 'CoreDNS', sublabel: 'kube-system :53', kind: 'coredns', x: 425, y: 140, status: 'active', annotation: 'A -> 10.96.18.22' },
              { id: 'svc', label: 'orders Service', sublabel: '10.96.18.22', kind: 'service', x: 655, y: 280, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'p1', to: 'dns', kind: 'sync', label: 'UDP :53 Query', animated: true },
              { id: 'e2', from: 'p1', to: 'svc', kind: 'request', label: 'HTTP 10.96.18.22', animated: true },
            ],
          },
        ],
      },
      {
        id: 'services-and-network-policies',
        moduleId: 'networking',
        title: 'Services (ClusterIP, NodePort, LB) & NetworkPolicies',
        subtitle: 'Stable L4 load balancing via kube-proxy and zero-trust Pod firewalling.',
        durationMin: 12,
        level: 'Intermediate',
        ckaDomain: 'Services & Networking',
        objectives: [
          'Compare ClusterIP, NodePort (30000-32767), LoadBalancer, and Headless Services',
          'How EndpointSlices track healthy backend Pods dynamically',
          'Writing Default-Deny and allow-list NetworkPolicies for Ingress and Egress',
        ],
        steps: [
          {
            id: 1,
            shortTitle: 'Service Types',
            title: 'Stable virtual IP in front of ephemeral Pods',
            category: 'Traffic',
            paragraphs: [
              'ClusterIP (default) exposes a Service strictly inside the cluster. NodePort opens the same high port (30000–32767) on every worker node, and LoadBalancer provisions an external cloud LB pointing at those NodePorts.',
              'Behind the scenes, ClusterIP is not a real NIC — kube-proxy intercepts packets destined for the virtual IP and DNATs them evenly across ready Pod IPs.',
            ],
            command: 'kubectl expose deployment web --port=80 --target-port=8080 --type=ClusterIP',
            yaml: `apiVersion: v1
kind: Service
metadata:
  name: web
spec:
  type: ClusterIP
  selector:
    app: web
  ports:
  - port: 80
    targetPort: 8080`,
            metrics: [
              { label: 'ClusterIP', value: 'Internal Virtual IP', tone: 'good' },
              { label: 'NodePort', value: '30000 - 32767' },
              { label: 'LoadBalancer', value: 'Cloud External IP' },
              { label: 'Layer', value: 'L4 TCP / UDP' },
            ],
            nodes: [
              { id: 'ext', label: 'Cloud LB', sublabel: 'Public IP :443', kind: 'ingress', x: 130, y: 215, status: 'active' },
              { id: 'svc', label: 'Service (ClusterIP)', sublabel: '10.96.24.10 :80', kind: 'service', x: 390, y: 215, status: 'active', annotation: 'kube-proxy DNAT' },
              { id: 'p1', label: 'web-1', sublabel: '10.244.1.9:8080', kind: 'pod', x: 660, y: 140, status: 'healthy' },
              { id: 'p2', label: 'web-2', sublabel: '10.244.2.14:8080', kind: 'pod', x: 660, y: 290, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'ext', to: 'svc', kind: 'request', label: 'NodePort 30080', animated: true },
              { id: 'e2', from: 'svc', to: 'p1', kind: 'reconcile', label: '50%', animated: true },
              { id: 'e3', from: 'svc', to: 'p2', kind: 'reconcile', label: '50%', animated: true },
            ],
          },
          {
            id: 2,
            shortTitle: 'NetworkPolicy',
            title: 'Zero-Trust Pod Firewalling with Default Deny',
            category: 'Security',
            paragraphs: [
              'By default, Kubernetes allows ALL Pods to talk to ALL other Pods — even across namespaces! In production and on the CKA exam, you lock down sensitive tiers with NetworkPolicy.',
              'Start with a Default-Deny Ingress policy (podSelector: {} with no ingress rules), then add an explicit allow policy so ONLY pods labeled role=api can reach role=db on TCP port 5432.',
            ],
            keyIdea: 'NetworkPolicies are additive allow-lists enforced by your CNI (Calico/Cilium). Remember to explicitly allow UDP/TCP port 53 when restricting Egress so DNS still works!',
            yaml: `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-api-to-db
spec:
  podSelector:
    matchLabels:
      role: db
  policyTypes: ["Ingress"]
  ingress:
  - from:
    - podSelector:
        matchLabels:
          role: api
    ports:
    - protocol: TCP
      port: 5432`,
            metrics: [
              { label: 'Default Mode', value: 'Allow All -> Deny', tone: 'warn' },
              { label: 'Allowed Src', value: 'role=api :5432', tone: 'good' },
              { label: 'Blocked Src', value: 'role=web (Dropped)', tone: 'bad' },
              { label: 'Enforced By', value: 'CNI (Calico/Cilium)' },
            ],
            nodes: [
              { id: 'api', label: 'API Pod', sublabel: 'role=api', kind: 'pod', x: 165, y: 130, status: 'healthy' },
              { id: 'web', label: 'Public Web Pod', sublabel: 'role=web', kind: 'pod', x: 165, y: 300, status: 'warning' },
              { id: 'np', label: 'NetworkPolicy', sublabel: 'Allow role=api:5432', kind: 'rbac', x: 420, y: 215, status: 'active' },
              { id: 'db', label: 'Postgres Pod', sublabel: 'role=db :5432', kind: 'etcd', x: 665, y: 215, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'api', to: 'np', kind: 'request', label: 'Allowed', animated: true },
              { id: 'e2', from: 'np', to: 'db', kind: 'reconcile', label: 'TCP 5432', animated: true },
              { id: 'e3', from: 'web', to: 'np', kind: 'blocked', label: 'DROPPED', dashed: true },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'ingress-istio',
    number: '05',
    title: 'Ingress, Gateway & Istio Mesh',
    level: 'Advanced',
    accentColor: '#7C3AED',
    summary: 'L7 HTTP routing with Ingress & Gateway API, plus complete Istio Service Mesh: Envoy sidecars, VirtualServices, Canary releases, Circuit Breaking, and Strict mTLS.',
    lessons: [
      {
        id: 'ingress-and-gateway-api',
        moduleId: 'ingress-istio',
        title: 'Ingress Controllers & Kubernetes Gateway API',
        subtitle: 'Route HTTPS domains and URL paths to dozens of internal Services through one edge gateway.',
        durationMin: 10,
        level: 'Intermediate',
        ckaDomain: 'Services & Networking',
        objectives: [
          'Why Ingress saves money and simplifies TLS compared to 20 LoadBalancer Services',
          'Host-based and Path-based routing rules with TLS termination Secrets',
          'Why Kubernetes Gateway API (GatewayClass, Gateway, HTTPRoute) is the modern successor to Ingress',
        ],
        steps: [
          {
            id: 1,
            shortTitle: 'L7 Ingress',
            title: 'One entry point, smart HTTP path & host routing',
            category: 'Traffic',
            paragraphs: [
              'A Service only understands Layer-4 TCP/UDP ports. An Ingress object brings Layer-7 HTTP/HTTPS intelligence: inspect the Host header (api.shop.io) and path (/orders vs /catalog), terminate TLS certificates, and forward to internal ClusterIP Services.',
              'Remember: creating an Ingress YAML does nothing until an Ingress Controller (like NGINX, Traefik, or Envoy) is installed in the cluster to watch and implement those rules.',
            ],
            yaml: `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop-ingress
spec:
  ingressClassName: nginx
  tls:
  - hosts: ["shop.example.com"]
    secretName: shop-tls-cert
  rules:
  - host: shop.example.com
    http:
      paths:
      - path: /catalog
        pathType: Prefix
        backend:
          service: { name: catalog-svc, port: { number: 80 } }
      - path: /orders
        pathType: Prefix
        backend:
          service: { name: orders-svc, port: { number: 80 } }`,
            metrics: [
              { label: 'Layer', value: 'L7 HTTP/HTTPS', tone: 'good' },
              { label: 'TLS', value: 'Terminated at Edge', tone: 'good' },
              { label: 'Cloud LBs', value: '1 shared LB', tone: 'good' },
              { label: 'Successor', value: 'Gateway API' },
            ],
            nodes: [
              { id: 'user', label: 'HTTPS Client', sublabel: 'shop.example.com', kind: 'client', x: 120, y: 215, status: 'active' },
              { id: 'ing', label: 'NGINX Ingress', sublabel: 'TLS + Path Router', kind: 'ingress', x: 375, y: 215, status: 'active', annotation: 'secret: shop-tls-cert' },
              { id: 's1', label: 'catalog-svc', sublabel: '/catalog -> Pods', kind: 'service', x: 655, y: 135, status: 'healthy' },
              { id: 's2', label: 'orders-svc', sublabel: '/orders -> Pods', kind: 'service', x: 655, y: 295, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'user', to: 'ing', kind: 'request', label: 'TLS 1.3 :443', animated: true },
              { id: 'e2', from: 'ing', to: 's1', kind: 'reconcile', label: '/catalog', animated: true },
              { id: 'e3', from: 'ing', to: 's2', kind: 'reconcile', label: '/orders', animated: true },
            ],
          },
          {
            id: 2,
            shortTitle: 'Gateway API',
            title: 'Role-oriented routing: Gateway + HTTPRoute',
            category: 'Architecture',
            paragraphs: [
              'Traditional Ingress relied on vendor-specific annotations for weights, header matching, and timeouts. The official Kubernetes Gateway API solves this with role-separated CRDs.',
              'Platform engineers manage GatewayClass and Gateway (listeners, TLS certs), while app developers attach HTTPRoute objects supporting native weighted traffic splitting, header routing, and mirror rules.',
            ],
            keyIdea: 'Gateway API is now part of the modern CKA curriculum — know how HTTPRoute binds via parentRefs to a Gateway.',
            yaml: `apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: checkout-route
spec:
  parentRefs:
  - name: prod-gateway
  rules:
  - backendRefs:
    - name: checkout-v1
      port: 80
      weight: 90
    - name: checkout-v2
      port: 80
      weight: 10`,
            metrics: [
              { label: 'Infra Team', value: 'GatewayClass + Gateway' },
              { label: 'App Team', value: 'HTTPRoute / GRPCRoute', tone: 'good' },
              { label: 'Canary Split', value: '90% v1 / 10% v2', tone: 'good' },
              { label: 'CKA 2025+', value: 'Core Exam Topic', tone: 'good' },
            ],
            nodes: [
              { id: 'gw', label: 'prod-gateway', sublabel: 'Platform Owned', kind: 'ingress', x: 165, y: 215, status: 'active' },
              { id: 'hr', label: 'HTTPRoute', sublabel: 'App Team Owned', kind: 'config', x: 410, y: 215, status: 'active' },
              { id: 'v1', label: 'checkout-v1', sublabel: 'weight: 90', kind: 'pod', x: 655, y: 140, status: 'healthy' },
              { id: 'v2', label: 'checkout-v2', sublabel: 'weight: 10', kind: 'pod', x: 655, y: 290, status: 'active' },
            ],
            edges: [
              { id: 'e1', from: 'gw', to: 'hr', kind: 'request', label: 'parentRef', animated: true },
              { id: 'e2', from: 'hr', to: 'v1', kind: 'reconcile', label: '90%', animated: true },
              { id: 'e3', from: 'hr', to: 'v2', kind: 'mtls', label: '10% canary', animated: true },
            ],
          },
        ],
      },
      {
        id: 'istio-service-mesh',
        moduleId: 'ingress-istio',
        title: 'Istio Service Mesh: Envoy, VirtualService & mTLS',
        subtitle: 'Zero-code traffic splitting, retries, circuit breaking, and automatic mutual TLS encryption.',
        durationMin: 14,
        level: 'Advanced',
        ckaDomain: 'Service Mesh & Production Traffic',
        objectives: [
          'Istio Control Plane (istiod) vs Data Plane (injected Envoy sidecar proxies)',
          'How Istio Gateway, VirtualService, and DestinationRule work together',
          'Canary 90/10 traffic shifting, header-based testing, and circuit breaking',
          'Zero-trust East-West encryption with PeerAuthentication STRICT mTLS',
        ],
        steps: [
          {
            id: 1,
            shortTitle: 'Sidecar Mesh',
            title: 'istiod pushes xDS config to every Envoy sidecar',
            category: 'Architecture',
            paragraphs: [
              'When you label a namespace with istio-injection=enabled, Istio’s mutating admission webhook automatically injects an Envoy proxy sidecar container alongside every application container.',
              'Your app code makes plain HTTP calls; iptables transparently intercepts traffic through Envoy. The istiod control plane pushes routing, retries, and SPIFFE X.509 certificates dynamically over xDS gRPC.',
            ],
            keyIdea: 'Istio separates business logic from distributed-systems plumbing: retries, timeouts, telemetry, and mTLS happen in Envoy without touching a line of app code.',
            command: 'kubectl label namespace prod istio-injection=enabled && istioctl analyze',
            metrics: [
              { label: 'Control Plane', value: 'istiod (xDS + CA)', tone: 'good' },
              { label: 'Data Plane', value: 'Envoy Sidecar', tone: 'good' },
              { label: 'Identity', value: 'SPIFFE X.509 Certs', tone: 'good' },
              { label: 'App Changes', value: 'Zero Code Edits', tone: 'good' },
            ],
            nodes: [
              { id: 'istiod', label: 'istiod', sublabel: 'xDS Config + Cert CA', kind: 'controller', x: 400, y: 95, status: 'active' },
              { id: 'e1', label: 'Frontend + Envoy', sublabel: 'Sidecar Proxy', kind: 'envoy', x: 185, y: 275, status: 'healthy' },
              { id: 'e2', label: 'Payments + Envoy', sublabel: 'Sidecar Proxy', kind: 'envoy', x: 615, y: 275, status: 'healthy' },
            ],
            edges: [
              { id: 'a', from: 'istiod', to: 'e1', kind: 'sync', label: 'xDS + Cert', animated: true },
              { id: 'b', from: 'istiod', to: 'e2', kind: 'sync', label: 'xDS + Cert', animated: true },
              { id: 'c', from: 'e1', to: 'e2', kind: 'mtls', label: 'Encrypted mTLS', animated: true },
            ],
          },
          {
            id: 2,
            shortTitle: 'Canary Routing',
            title: 'Istio Gateway -> VirtualService -> DestinationRule',
            category: 'Traffic',
            paragraphs: [
              'Istio splits ingress and routing cleanly across three CRDs: Gateway opens external ports (:443), VirtualService defines how requests route (90% to subset v1, 10% to subset v2, plus 3 retries on 503), and DestinationRule defines subsets by Pod labels plus connection pool / circuit breaker limits.',
              'You can shift traffic from 10% -> 50% -> 100% smoothly without touching Deployment replica ratios!',
            ],
            yaml: `apiVersion: networking.istio.io/v1beta1
kind: VirtualService
metadata:
  name: reviews-route
spec:
  hosts: ["reviews.prod.svc.cluster.local"]
  http:
  - route:
    - destination: { host: reviews, subset: v1 }
      weight: 90
    - destination: { host: reviews, subset: v2 }
      weight: 10
    retries:
      attempts: 3
      perTryTimeout: 2s
---
apiVersion: networking.istio.io/v1beta1
kind: DestinationRule
metadata:
  name: reviews-subsets
spec:
  host: reviews
  trafficPolicy:
    outlierDetection:
      consecutive5xxErrors: 3
      baseEjectionTime: 30s
  subsets:
  - name: v1
    labels: { version: v1 }
  - name: v2
    labels: { version: v2 }`,
            metrics: [
              { label: 'v1 Traffic', value: '90% stable', tone: 'good' },
              { label: 'v2 Traffic', value: '10% canary', tone: 'good' },
              { label: 'Retries', value: '3x (2s timeout)' },
              { label: 'Circuit Break', value: 'Eject on 3x 5xx', tone: 'warn' },
            ],
            nodes: [
              { id: 'igw', label: 'Istio IngressGW', sublabel: 'Gateway :443', kind: 'ingress', x: 120, y: 215, status: 'active' },
              { id: 'vs', label: 'VirtualService', sublabel: '90/10 + Retries', kind: 'envoy', x: 380, y: 215, status: 'active' },
              { id: 'v1', label: 'subset: v1', sublabel: 'version=v1 (90%)', kind: 'pod', x: 660, y: 130, status: 'healthy' },
              { id: 'v2', label: 'subset: v2', sublabel: 'version=v2 (10%)', kind: 'pod', x: 660, y: 300, status: 'active', annotation: 'Canary Release' },
            ],
            edges: [
              { id: 'e1', from: 'igw', to: 'vs', kind: 'request', animated: true },
              { id: 'e2', from: 'vs', to: 'v1', kind: 'reconcile', label: '90% weight', animated: true },
              { id: 'e3', from: 'vs', to: 'v2', kind: 'mtls', label: '10% weight', animated: true },
            ],
          },
          {
            id: 3,
            shortTitle: 'Strict mTLS',
            title: 'Zero-Trust encryption & AuthorizationPolicy',
            category: 'Security',
            paragraphs: [
              'With PeerAuthentication set to STRICT, Envoy rejects any unencrypted plaintext connection inside the mesh and rotates short-lived workload certificates automatically every 24 hours.',
              'Combine mTLS with Istio AuthorizationPolicy to enforce L7 rules such as: "Only ServiceAccount frontend may send GET /api/v1/orders to the orders service."',
            ],
            yaml: `apiVersion: security.istio.io/v1beta1
kind: PeerAuthentication
metadata:
  name: default-strict
  namespace: prod
spec:
  mtls:
    mode: STRICT`,
            metrics: [
              { label: 'mTLS Mode', value: 'STRICT', tone: 'good' },
              { label: 'Cert Rotation', value: 'Auto 24h (SPIFFE)', tone: 'good' },
              { label: 'Plaintext Pod', value: 'Rejected (403/RST)', tone: 'bad' },
              { label: 'L7 AuthZ', value: 'Method + Path', tone: 'good' },
            ],
            nodes: [
              { id: 'mesh', label: 'Mesh Pod (mTLS)', sublabel: 'spiffe://prod/sa/web', kind: 'envoy', x: 165, y: 130, status: 'healthy' },
              { id: 'rogue', label: 'Plaintext Pod', sublabel: 'No Sidecar Cert', kind: 'pod', x: 165, y: 305, status: 'error' },
              { id: 'pa', label: 'PeerAuthentication', sublabel: 'mode: STRICT', kind: 'rbac', x: 430, y: 215, status: 'active' },
              { id: 'pay', label: 'Payments Service', sublabel: 'Envoy Verified', kind: 'envoy', x: 665, y: 215, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'mesh', to: 'pa', kind: 'mtls', label: 'Valid mTLS Cert', animated: true },
              { id: 'e2', from: 'pa', to: 'pay', kind: 'mtls', label: 'Verified', animated: true },
              { id: 'e3', from: 'rogue', to: 'pa', kind: 'blocked', label: 'Rejected Plaintext', dashed: true },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'storage',
    number: '06',
    title: 'Storage & Volumes',
    level: 'Intermediate',
    accentColor: '#0D9488',
    summary: 'Ephemeral volumes, PersistentVolumes (PV), PersistentVolumeClaims (PVC), Dynamic StorageClasses, AccessModes, and CSI drivers.',
    lessons: [
      {
        id: 'volumes-pv-pvc-storageclass',
        moduleId: 'storage',
        title: 'Volumes, PV, PVC & Dynamic StorageClasses',
        subtitle: 'Decouple application storage requests from underlying cloud disks, NFS, and CSI drivers.',
        durationMin: 11,
        level: 'Intermediate',
        ckaDomain: 'Storage',
        objectives: [
          'Ephemeral Volumes (emptyDir, hostPath) vs Persistent storage lifecycle',
          'How PVC claims bind to PVs by capacity, AccessMode, and StorageClass',
          'Dynamic Provisioning via CSI drivers and VolumeBindingMode: WaitForFirstConsumer',
          'Reclaim Policies: Retain vs Delete',
        ],
        steps: [
          {
            id: 1,
            shortTitle: 'PV vs PVC',
            title: 'Separate storage infrastructure from app requests',
            category: 'Storage',
            paragraphs: [
              'Container filesystems vanish when a container restarts. emptyDir survives container restarts inside a Pod, but disappears when the Pod is deleted.',
              'To persist data beyond Pod lifetimes, Kubernetes splits storage into two objects: PersistentVolume (a cluster-wide slice of disk) and PersistentVolumeClaim (a namespaced developer request like "Give me 10Gi ReadWriteOnce").',
            ],
            keyIdea: 'A Pod mounts a PVC, never a raw cloud disk ID — keeping your application YAML portable across AWS EBS, GCP PD, Azure Disk, and on-prem Ceph.',
            yaml: `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: db-data-claim
spec:
  accessModes:
  - ReadWriteOnce
  storageClassName: fast-ssd
  resources:
    requests:
      storage: 10Gi`,
            metrics: [
              { label: 'AccessModes', value: 'RWO / ROX / RWX' },
              { label: 'PVC Status', value: 'Bound (10Gi)', tone: 'good' },
              { label: 'Scope', value: 'PV=Cluster / PVC=NS' },
              { label: 'Mount Path', value: '/var/lib/postgresql' },
            ],
            nodes: [
              { id: 'pod', label: 'Postgres Pod', sublabel: 'mount: /var/lib/pg', kind: 'pod', x: 150, y: 215, status: 'healthy' },
              { id: 'pvc', label: 'PVC: db-data', sublabel: '10Gi · RWO · Bound', kind: 'config', x: 405, y: 215, status: 'active' },
              { id: 'pv', label: 'PV (CSI Disk)', sublabel: '10Gi NVMe Block', kind: 'volume', x: 660, y: 215, status: 'healthy', annotation: 'Survives Pod delete' },
            ],
            edges: [
              { id: 'e1', from: 'pod', to: 'pvc', kind: 'request', label: 'volumeMounts', animated: true },
              { id: 'e2', from: 'pvc', to: 'pv', kind: 'sync', label: '1-to-1 Bound', animated: true },
            ],
          },
          {
            id: 2,
            shortTitle: 'Dynamic CSI',
            title: 'StorageClass + WaitForFirstConsumer auto-provisions disks',
            category: 'Reconcile',
            paragraphs: [
              'Pre-creating PVs manually does not scale. Instead, cluster admins define a StorageClass pointing to a CSI provisioner (e.g., ebs.csi.aws.com or pd.csi.storage.gke.io).',
              'Setting volumeBindingMode: WaitForFirstConsumer is a critical production best practice: Kubernetes waits until kube-scheduler picks a Worker Node’s Availability Zone BEFORE provisioning the disk, preventing cross-zone mount failures!',
            ],
            whatChanged: [
              '+ Scheduler placed Pod in zone us-east-1b first',
              '+ CSI driver dynamically created 10Gi disk in us-east-1b and bound PVC',
            ],
            command: 'kubectl get storageclass,pvc,pv',
            yaml: `apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: fast-ssd
provisioner: pd.csi.storage.gke.io
volumeBindingMode: WaitForFirstConsumer
reclaimPolicy: Retain
allowVolumeExpansion: true`,
            metrics: [
              { label: 'Provisioning', value: 'Dynamic (CSI)', tone: 'good' },
              { label: 'Binding Mode', value: 'WaitForFirstConsumer', tone: 'good' },
              { label: 'Reclaim Policy', value: 'Retain (Safe)', tone: 'good' },
              { label: 'Resize Online', value: 'allowVolumeExpansion' },
            ],
            nodes: [
              { id: 'pvc', label: 'New PVC', sublabel: 'sc: fast-ssd', kind: 'config', x: 145, y: 215, status: 'active' },
              { id: 'sc', label: 'StorageClass', sublabel: 'CSI Provisioner', kind: 'controller', x: 405, y: 140, status: 'active', annotation: 'WaitForFirstConsumer' },
              { id: 'disk', label: 'Cloud SSD (AZ-b)', sublabel: 'Auto-created PV', kind: 'volume', x: 660, y: 240, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'pvc', to: 'sc', kind: 'request', label: 'Request 10Gi', animated: true },
              { id: 'e2', from: 'sc', to: 'disk', kind: 'reconcile', label: 'CSI CreateVolume', animated: true },
            ],
          },
        ],
      },
    ],
  },
];
