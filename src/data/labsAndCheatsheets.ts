import type { CheatsheetCommand, PracticeChallenge, YamlTemplate } from '../types/k8s';
import { createBaseClusterState } from '../engine/k8sSimulator';

export const PRACTICE_CHALLENGES: PracticeChallenge[] = [
  {
    id: 'cka-scale-deploy',
    number: '01',
    title: 'Create & Scale a Production Deployment',
    domain: 'Workloads & Scheduling',
    level: 'Beginner',
    prompt:
      'Create a new Deployment named "payments" running image "nginx:1.27" with 3 running replicas. Verify your pods with "kubectl get pods".',
    hint: 'Run: kubectl create deployment payments --image=nginx:1.27 --replicas=3 (or create with 1 replica and use kubectl scale).',
    solutionCommand: 'kubectl create deployment payments --image=nginx:1.27 --replicas=3',
    starterYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: payments
spec:
  replicas: 3
  selector:
    matchLabels:
      app: payments
  template:
    metadata:
      labels:
        app: payments
    spec:
      containers:
      - name: payments
        image: nginx:1.27`,
    initialState: () => createBaseClusterState(),
    verify: (state) => {
      const dep = state.deployments.find((d) => d.name === 'payments');
      const running = state.pods.filter((p) => p.labels.app === 'payments' && p.status === 'Running').length;
      if (dep && dep.replicas >= 3 && running >= 3) {
        return { passed: true, message: `Verified: deployment/payments has ${running}/3 Running replicas.` };
      }
      return {
        passed: false,
        message: 'Expected Deployment "payments" with 3 Running replicas.',
      };
    },
  },
  {
    id: 'cka-expose-service',
    number: '02',
    title: 'Expose Deployment via NodePort Service',
    domain: 'Services & Networking',
    level: 'Beginner',
    prompt:
      'Expose the existing "web-frontend" Deployment as a Service named "web-frontend" on port 80 with type NodePort so external traffic can reach it.',
    hint: 'Use kubectl expose deployment web-frontend --port=80 --type=NodePort',
    solutionCommand: 'kubectl expose deployment web-frontend --port=80 --type=NodePort',
    starterYaml: `apiVersion: v1
kind: Service
metadata:
  name: web-frontend
spec:
  type: NodePort
  selector:
    app: web-frontend
  ports:
  - port: 80
    targetPort: 80`,
    initialState: () => createBaseClusterState(),
    verify: (state) => {
      const svc = state.services.find((s) => s.name === 'web-frontend' && s.type === 'NodePort');
      if (svc) {
        return { passed: true, message: `Verified: service/web-frontend exposed (${svc.type} on port ${svc.port}).` };
      }
      return { passed: false, message: 'Expected a NodePort Service named "web-frontend" exposing port 80.' };
    },
  },
  {
    id: 'cka-debug-crashloop',
    number: '03',
    title: 'Debug & Fix CrashLoopBackOff Deployment',
    domain: 'Troubleshooting',
    level: 'Intermediate',
    prompt:
      'The "checkout-api" Deployment is stuck in CrashLoopBackOff because of a broken image tag ("checkout:broken"). Inspect the pod logs, then update the image to "checkout:2.4" (or roll back) so all pods become Running.',
    hint: 'Run "kubectl describe pod checkout-api" then "kubectl set image deployment/checkout-api app=checkout:2.4".',
    solutionCommand: 'kubectl set image deployment/checkout-api app=checkout:2.4',
    initialState: () => {
      const base = createBaseClusterState();
      base.deployments.push({
        name: 'checkout-api',
        namespace: 'default',
        replicas: 2,
        image: 'checkout:broken',
        selector: { app: 'checkout-api' },
      });
      base.pods.push(
        {
          name: 'checkout-api-9b1f2-x1',
          namespace: 'default',
          node: 'worker-01',
          status: 'CrashLoopBackOff',
          image: 'checkout:broken',
          restarts: 6,
          cpuPct: 0,
          labels: { app: 'checkout-api' },
        },
        {
          name: 'checkout-api-9b1f2-x2',
          namespace: 'default',
          node: 'worker-02',
          status: 'CrashLoopBackOff',
          image: 'checkout:broken',
          restarts: 5,
          cpuPct: 0,
          labels: { app: 'checkout-api' },
        }
      );
      base.events.unshift('Warning  BackOff  pod/checkout-api-9b1f2-x1  Back-off restarting failed container');
      return base;
    },
    verify: (state) => {
      const healthy = state.pods.filter((p) => p.labels.app === 'checkout-api' && p.status === 'Running').length;
      if (healthy >= 2) {
        return { passed: true, message: 'Verified: checkout-api pods recovered and Running (2/2).' };
      }
      return { passed: false, message: 'checkout-api pods are still crashing — update the Deployment image or run rollout undo.' };
    },
  },
  {
    id: 'cka-rbac-least-priv',
    number: '04',
    title: 'Configure Least-Privilege RBAC Role & Binding',
    domain: 'Security & RBAC',
    level: 'Intermediate',
    prompt:
      'Create a Role named "pod-reader" allowing verbs "get,list" on resource "pods", bind it to user "dev-alice" via a RoleBinding, and verify with "kubectl auth can-i get pods --as=dev-alice".',
    hint: 'Run: kubectl create role pod-reader --verb=get,list --resource=pods, then kubectl create rolebinding alice-read --role=pod-reader --user=dev-alice',
    solutionCommand: 'kubectl create role pod-reader --verb=get,list --resource=pods',
    starterYaml: `apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: pod-reader
rules:
- apiGroups: [""]
  resources: ["pods"]
  verbs: ["get", "list"]`,
    initialState: () => createBaseClusterState(),
    verify: (state) => {
      const hasRole = state.roles.some((r) => r.name === 'pod-reader' && r.resources.includes('pods'));
      const hasBind = state.roleBindings.some((rb) => rb.role === 'pod-reader' && rb.subject === 'dev-alice');
      if (hasRole && hasBind) {
        return { passed: true, message: 'Verified: dev-alice can now get/list pods via Role pod-reader.' };
      }
      return {
        passed: false,
        message: !hasRole
          ? 'Step 1: Create Role "pod-reader" with get,list on pods.'
          : 'Step 2: Create RoleBinding binding role "pod-reader" to user "dev-alice".',
      };
    },
  },
  {
    id: 'cka-netpol-deny',
    number: '05',
    title: 'Apply Zero-Trust Default-Deny NetworkPolicy',
    domain: 'Services & Networking',
    level: 'Intermediate',
    prompt:
      'Use the YAML Editor on the right to apply a Default-Deny Ingress NetworkPolicy named "default-deny-ingress" protecting all Pods in the default namespace.',
    hint: 'Click "Apply YAML Manifest" with the starter NetworkPolicy (podSelector: {} and policyTypes: ["Ingress"]).',
    solutionCommand: 'kubectl get netpol',
    starterYaml: `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-ingress
  namespace: default
spec:
  podSelector: {}
  policyTypes:
  - Ingress`,
    initialState: () => createBaseClusterState(),
    verify: (state) => {
      const ok = state.networkPolicies.some((np) => np.defaultDeny);
      if (ok) {
        return { passed: true, message: 'Verified: Default-Deny Ingress NetworkPolicy is enforced.' };
      }
      return { passed: false, message: 'Apply a NetworkPolicy with podSelector: {} using the YAML Editor.' };
    },
  },
  {
    id: 'cka-pvc-provision',
    number: '06',
    title: 'Dynamically Provision a 20Gi PersistentVolumeClaim',
    domain: 'Storage',
    level: 'Intermediate',
    prompt:
      'Apply a PersistentVolumeClaim named "pg-storage" requesting 20Gi using StorageClass "fast-ssd", then confirm it is Bound with "kubectl get pvc".',
    hint: 'Review the starter PersistentVolumeClaim YAML and click "Apply YAML Manifest".',
    solutionCommand: 'kubectl get pvc',
    starterYaml: `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: pg-storage
spec:
  accessModes:
  - ReadWriteOnce
  storageClassName: fast-ssd
  resources:
    requests:
      storage: 20Gi`,
    initialState: () => createBaseClusterState(),
    verify: (state) => {
      const pvc = state.pvcs.find((p) => p.name === 'pg-storage' && p.status === 'Bound');
      if (pvc) {
        return { passed: true, message: `Verified: PVC pg-storage Bound (${pvc.capacity} via ${pvc.storageClass}).` };
      }
      return { passed: false, message: 'Apply the PersistentVolumeClaim manifest named "pg-storage".' };
    },
  },
  {
    id: 'cka-istio-canary',
    number: '07',
    title: 'Configure Istio 90/10 Canary VirtualService',
    domain: 'Istio Service Mesh',
    level: 'Advanced',
    prompt:
      'Apply an Istio VirtualService named "shop-canary" splitting traffic 90% to subset v1 and 10% to subset v2, then validate the mesh using "istioctl analyze".',
    hint: 'Apply the VirtualService YAML manifest and run "istioctl analyze" in the terminal.',
    solutionCommand: 'istioctl analyze',
    starterYaml: `apiVersion: networking.istio.io/v1beta1
kind: VirtualService
metadata:
  name: shop-canary
spec:
  hosts:
  - web-frontend
  http:
  - route:
    - destination:
        host: web-frontend
        subset: v1
      weight: 90
    - destination:
        host: web-frontend
        subset: v2
      weight: 10`,
    initialState: () => createBaseClusterState(),
    verify: (state) => {
      const vs = state.virtualServices.find((v) => v.name === 'shop-canary' && v.v1Weight === 90 && v.v2Weight === 10);
      if (vs) {
        return { passed: true, message: 'Verified: Istio VirtualService shop-canary active (90% v1 / 10% v2).' };
      }
      return { passed: false, message: 'Apply VirtualService "shop-canary" with 90/10 weights via the YAML Editor.' };
    },
  },
  {
    id: 'cka-drain-etcd',
    number: '08',
    title: 'Drain Worker Node & Capture etcd Snapshot',
    domain: 'Cluster Maintenance',
    level: 'Advanced',
    prompt:
      'Prepare the cluster for a minor version upgrade: (1) safely drain "worker-02" ignoring daemonsets, and (2) take an etcd snapshot saved to "/opt/etcd-backup.db".',
    hint: 'Run "kubectl drain worker-02 --ignore-daemonsets" and "etcdctl snapshot save /opt/etcd-backup.db".',
    solutionCommand: 'kubectl drain worker-02 --ignore-daemonsets',
    initialState: () => createBaseClusterState(),
    verify: (state) => {
      const drained = state.nodes.some((n) => n.name === 'worker-02' && n.status.includes('SchedulingDisabled'));
      const backedUp = state.etcdSnapshots.length > 0;
      if (drained && backedUp) {
        return { passed: true, message: 'Verified: worker-02 drained safely and etcd snapshot persisted.' };
      }
      return {
        passed: false,
        message: !drained
          ? 'Step 1: Drain worker-02 using kubectl drain worker-02 --ignore-daemonsets.'
          : 'Step 2: Save an etcd snapshot using etcdctl snapshot save /opt/etcd-backup.db.',
      };
    },
  },
];

export const CHEATSHEET_COMMANDS: CheatsheetCommand[] = [
  {
    id: 'c1',
    category: 'Core & Pods',
    command: 'kubectl run nginx --image=nginx:1.27 --port=80 --dry-run=client -o yaml > pod.yaml',
    description: 'Generate clean Pod YAML without creating the resource (essential CKA time-saver).',
  },
  {
    id: 'c2',
    category: 'Core & Pods',
    command: 'kubectl get pods -A -o wide --sort-by=.status.startTime',
    description: 'List all Pods across every namespace showing Pod IP, Worker Node, and start order.',
  },
  {
    id: 'c3',
    category: 'Core & Pods',
    command: 'kubectl exec -it <pod> -c <container> -- /bin/sh',
    description: 'Open an interactive shell inside a specific container of a running Pod.',
  },
  {
    id: 'c4',
    category: 'Deployments & Scaling',
    command: 'kubectl create deployment api --image=nginx:1.27 --replicas=3',
    description: 'Imperatively bootstrap a Deployment managed by a ReplicaSet.',
  },
  {
    id: 'c5',
    category: 'Deployments & Scaling',
    command: 'kubectl set image deployment/api nginx=nginx:1.28 && kubectl rollout status deploy/api',
    description: 'Trigger a zero-downtime RollingUpdate and watch progress live.',
  },
  {
    id: 'c6',
    category: 'Deployments & Scaling',
    command: 'kubectl rollout undo deployment/api --to-revision=1',
    description: 'Atomically roll back a broken Deployment to a prior stable ReplicaSet revision.',
  },
  {
    id: 'c7',
    category: 'Deployments & Scaling',
    command: 'kubectl autoscale deployment api --cpu-percent=70 --min=2 --max=10',
    description: 'Attach a HorizontalPodAutoscaler targeting 70% average CPU utilization.',
  },
  {
    id: 'c8',
    category: 'Services & Networking',
    command: 'kubectl expose deployment api --port=80 --target-port=8080 --type=ClusterIP',
    description: 'Create a stable virtual ClusterIP Service routing to all matching Pods.',
  },
  {
    id: 'c9',
    category: 'Services & Networking',
    command: 'kubectl get endpoints,endpointslices -l kubernetes.io/service-name=api',
    description: 'Verify which healthy Pod IPs are currently registered behind a Service.',
  },
  {
    id: 'c10',
    category: 'Services & Networking',
    command: 'kubectl run dns-test --rm -it --image=busybox:1.36 -- nslookup api.default.svc.cluster.local',
    description: 'Spin up a temporary Pod to test CoreDNS resolution and connectivity.',
  },
  {
    id: 'c11',
    category: 'Istio & Gateway',
    command: 'kubectl label namespace prod istio-injection=enabled',
    description: 'Enable automatic Envoy sidecar injection for all newly created Pods in a namespace.',
  },
  {
    id: 'c12',
    category: 'Istio & Gateway',
    command: 'istioctl analyze -n prod',
    description: 'Detect misconfigured VirtualServices, missing DestinationRule subsets, or mTLS conflicts.',
  },
  {
    id: 'c13',
    category: 'Istio & Gateway',
    command: 'istioctl proxy-status && istioctl proxy-config routes <pod>.prod',
    description: 'Inspect xDS sync status and live Envoy route tables inside a mesh sidecar.',
  },
  {
    id: 'c14',
    category: 'Storage & Config',
    command: 'kubectl create configmap app-cfg --from-env-file=.env',
    description: 'Load key-value pairs from a local env file directly into a ConfigMap.',
  },
  {
    id: 'c15',
    category: 'Storage & Config',
    command: 'kubectl get pv,pvc,sc',
    description: 'Audit PersistentVolumes, PersistentVolumeClaims, and StorageClass bindings together.',
  },
  {
    id: 'c16',
    category: 'RBAC & Security',
    command: 'kubectl create role pod-reader --verb=get,list,watch --resource=pods',
    description: 'Define a least-privilege namespaced RBAC Role.',
  },
  {
    id: 'c17',
    category: 'RBAC & Security',
    command: 'kubectl auth can-i delete pods --as=system:serviceaccount:prod:app-sa -n prod',
    description: 'Test whether a user or ServiceAccount is permitted to perform an API action.',
  },
  {
    id: 'c18',
    category: 'Troubleshooting & CKA',
    command: 'kubectl describe pod <name> && kubectl logs <name> --previous',
    description: 'Inspect scheduling/probe events and crash logs from the previously terminated container.',
  },
  {
    id: 'c19',
    category: 'Troubleshooting & CKA',
    command: 'kubectl drain <node> --ignore-daemonsets --delete-emptydir-data',
    description: 'Cordon and gracefully evict Pods from a Worker Node before OS or kubeadm upgrades.',
  },
  {
    id: 'c20',
    category: 'Troubleshooting & CKA',
    command: 'ETCDCTL_API=3 etcdctl --endpoints=https://127.0.0.1:2379 --cacert=/etc/kubernetes/pki/etcd/ca.crt --cert=/etc/kubernetes/pki/etcd/server.crt --key=/etc/kubernetes/pki/etcd/server.key snapshot save /opt/etcd.db',
    description: 'Take a verified, consistent etcd cluster backup before maintenance.',
  },
];

export const YAML_TEMPLATES: YamlTemplate[] = [
  {
    id: 'tpl-deployment',
    title: 'Production Deployment with Probes & SecurityContext',
    category: 'Workloads',
    summary: 'Zero-downtime RollingUpdate, resource requests/limits, readiness/liveness probes, and non-root hardening.',
    yaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: checkout-api
  namespace: prod
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: checkout-api
  template:
    metadata:
      labels:
        app: checkout-api
    spec:
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
      containers:
      - name: api
        image: ghcr.io/acme/checkout:2.4.0
        ports:
        - containerPort: 8080
        resources:
          requests: { cpu: "250m", memory: "256Mi" }
          limits:   { cpu: "500m", memory: "512Mi" }
        readinessProbe:
          httpGet: { path: /ready, port: 8080 }
          periodSeconds: 5
        livenessProbe:
          httpGet: { path: /healthz, port: 8080 }
          initialDelaySeconds: 15`,
  },
  {
    id: 'tpl-istio',
    title: 'Istio Gateway + VirtualService (90/10 Canary) + DestinationRule',
    category: 'Istio Mesh',
    summary: 'Complete Istio ingress, weighted canary split, retries, circuit breaking, and STRICT mTLS.',
    yaml: `apiVersion: networking.istio.io/v1beta1
kind: VirtualService
metadata:
  name: checkout-canary
  namespace: prod
spec:
  hosts: ["checkout.prod.svc.cluster.local"]
  http:
  - route:
    - destination: { host: checkout, subset: v1 }
      weight: 90
    - destination: { host: checkout, subset: v2 }
      weight: 10
    retries:
      attempts: 3
      perTryTimeout: 2s
---
apiVersion: networking.istio.io/v1beta1
kind: DestinationRule
metadata:
  name: checkout-subsets
  namespace: prod
spec:
  host: checkout
  trafficPolicy:
    outlierDetection:
      consecutive5xxErrors: 3
      baseEjectionTime: 30s
  subsets:
  - name: v1
    labels: { version: v1 }
  - name: v2
    labels: { version: v2 }
---
apiVersion: security.istio.io/v1beta1
kind: PeerAuthentication
metadata:
  name: default
  namespace: prod
spec:
  mtls:
    mode: STRICT`,
  },
  {
    id: 'tpl-netpol',
    title: 'Zero-Trust NetworkPolicy (Allow API -> DB + DNS Egress)',
    category: 'Networking',
    summary: 'Restricts database access solely to pods labeled role=api on port 5432.',
    yaml: `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: db-allow-api
  namespace: prod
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
  },
  {
    id: 'tpl-statefulset',
    title: 'StatefulSet + Headless Service + VolumeClaimTemplate',
    category: 'Storage',
    summary: 'Deterministic DNS identities (db-0, db-1) with sticky 20Gi CSI SSD claims.',
    yaml: `apiVersion: v1
kind: Service
metadata:
  name: pg-headless
spec:
  clusterIP: None
  selector: { app: postgres }
  ports: [{ port: 5432 }]
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: postgres
spec:
  serviceName: pg-headless
  replicas: 3
  selector:
    matchLabels: { app: postgres }
  template:
    metadata:
      labels: { app: postgres }
    spec:
      containers:
      - name: postgres
        image: postgres:16
        volumeMounts:
        - name: data
          mountPath: /var/lib/postgresql/data
  volumeClaimTemplates:
  - metadata:
      name: data
    spec:
      accessModes: ["ReadWriteOnce"]
      storageClassName: fast-ssd
      resources:
        requests: { storage: 20Gi }`,
  },
  {
    id: 'tpl-rbac',
    title: 'RBAC ServiceAccount + Role + RoleBinding',
    category: 'Security',
    summary: 'Grant read-only pod & log inspection to a dedicated workload ServiceAccount.',
    yaml: `apiVersion: v1
kind: ServiceAccount
metadata:
  name: observer-sa
  namespace: prod
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: pod-observer
  namespace: prod
rules:
- apiGroups: [""]
  resources: ["pods", "pods/log"]
  verbs: ["get", "list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: bind-observer
  namespace: prod
subjects:
- kind: ServiceAccount
  name: observer-sa
  namespace: prod
roleRef:
  kind: Role
  name: pod-observer
  apiGroup: rbac.authorization.k8s.io`,
  },
];

export const CKA_EXAM_DOMAINS = [
  {
    domain: 'Troubleshooting',
    weight: 30,
    topics: 'Cluster & node failures, kubelet/systemd logs, Pod CrashLoopBackOff, Service Endpoints, DNS & networking debug',
  },
  {
    domain: 'Cluster Architecture, Installation & Configuration',
    weight: 25,
    topics: 'RBAC, kubeadm bootstrap & upgrades, HA Control Plane, etcd backup & restore, Helm & Kustomize, CRDs/Operators',
  },
  {
    domain: 'Services & Networking',
    weight: 20,
    topics: 'Pod-to-Pod CNI networking, ClusterIP/NodePort/LB Services, CoreDNS, Ingress, Gateway API, NetworkPolicies',
  },
  {
    domain: 'Workloads & Scheduling',
    weight: 15,
    topics: 'Deployments, rolling updates/rollbacks, ConfigMaps & Secrets, HPA/VPA autoscaling, Taints, Affinity & Limits',
  },
  {
    domain: 'Storage',
    weight: 10,
    topics: 'StorageClasses, dynamic CSI provisioning, VolumeModes, AccessModes, Reclaim policies, PV & PVC lifecycle',
  },
];
