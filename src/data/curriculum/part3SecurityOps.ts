import type { CourseModule } from '../../types/k8s';

export const part3Modules: CourseModule[] = [
  {
    id: 'config-packaging',
    number: '07',
    title: 'Config, Secrets & Helm',
    level: 'Intermediate',
    accentColor: '#CA8A04',
    summary: 'Externalize configuration cleanly with ConfigMaps & encrypted Secrets, and package multi-environment apps with Helm & Kustomize.',
    lessons: [
      {
        id: 'configmaps-and-secrets',
        moduleId: 'config-packaging',
        title: 'ConfigMaps & Secrets Management',
        subtitle: 'Keep container images immutable across dev, staging, and production.',
        durationMin: 9,
        level: 'Beginner',
        ckaDomain: 'Workloads & Scheduling',
        objectives: [
          'Injecting ConfigMaps as environment variables vs mounted read-only files',
          'Why Base64 in Secrets is encoding, NOT encryption — and how etcd KMS encryption protects them',
          'Mounting Secrets with External Secrets Operator / CSI Secrets Store',
        ],
        steps: [
          {
            id: 1,
            shortTitle: 'Decouple Config',
            title: 'Build one container image, configure it per environment',
            category: 'Architecture',
            paragraphs: [
              'Never bake database URLs or API keys into a Docker image. Store non-sensitive settings in a ConfigMap and credentials in a Secret, then inject them into Pods via envFrom or volumeMounts.',
              'Bonus: ConfigMaps mounted as files automatically sync updates inside the running Pod (~60s kubelet sync), whereas env variables require a Pod restart to pick up changes.',
            ],
            keyIdea: 'Base64 encoding in a Secret is trivial to decode. Always enable EncryptionConfiguration (KMS v2) on kube-apiserver and restrict Secret read access via RBAC.',
            command: 'kubectl create configmap app-cfg --from-literal=LOG_LEVEL=info && kubectl create secret generic db-creds --from-literal=PASS=s3cr3t',
            yaml: `envFrom:
- configMapRef:
    name: app-cfg
- secretRef:
    name: db-creds`,
            metrics: [
              { label: 'ConfigMap', value: 'Plaintext K/V' },
              { label: 'Secret', value: 'Base64 + KMS at rest', tone: 'good' },
              { label: 'Vol Mount', value: 'Hot-reloads in Pod', tone: 'good' },
              { label: 'Max Size', value: '1 MiB (etcd limit)' },
            ],
            nodes: [
              { id: 'cm', label: 'ConfigMap', sublabel: 'LOG_LEVEL=info', kind: 'config', x: 170, y: 135, status: 'healthy' },
              { id: 'sec', label: 'Secret (KMS)', sublabel: 'DB_PASS=••••', kind: 'rbac', x: 170, y: 295, status: 'active' },
              { id: 'pod', label: 'App Pod', sublabel: 'Immutable Image', kind: 'pod', x: 560, y: 215, status: 'healthy', annotation: 'envFrom + /etc/cfg' },
            ],
            edges: [
              { id: 'e1', from: 'cm', to: 'pod', kind: 'sync', label: 'Mount / Env', animated: true },
              { id: 'e2', from: 'sec', to: 'pod', kind: 'mtls', label: 'tmpfs RAM Mount', animated: true },
            ],
          },
        ],
      },
      {
        id: 'helm-and-kustomize',
        moduleId: 'config-packaging',
        title: 'Helm Charts, Kustomize & GitOps',
        subtitle: 'Template, version, upgrade, and roll back complex multi-manifest Kubernetes apps.',
        durationMin: 10,
        level: 'Intermediate',
        ckaDomain: 'Cluster Architecture',
        objectives: [
          'Helm Chart anatomy: Chart.yaml, values.yaml, templates/, and release history',
          'Installing, upgrading, and rolling back releases with helm CLI',
          'Template-free declarative overlays with built-in Kustomize (kubectl apply -k)',
        ],
        steps: [
          {
            id: 1,
            shortTitle: 'Helm Pipeline',
            title: 'Render Go templates + values.yaml into versioned releases',
            category: 'Command',
            paragraphs: [
              'A real microservice needs 12+ YAML files (Deployment, Service, Ingress, HPA, RBAC, ConfigMap, PDB). Helm packages them into a reusable Chart parameterized by values.yaml.',
              'Every helm install or helm upgrade stores a compressed release revision inside a Kubernetes Secret, enabling instant helm rollback across all 12 objects simultaneously.',
            ],
            command: 'helm upgrade --install shop ./charts/shop -f values-prod.yaml --atomic',
            metrics: [
              { label: 'Packaging', value: 'Helm v3 (Client-only)', tone: 'good' },
              { label: 'State', value: 'Stored in K8s Secret' },
              { label: 'Rollback', value: 'helm rollback shop 1', tone: 'good' },
              { label: 'Alternative', value: 'Kustomize (kubectl -k)' },
            ],
            nodes: [
              { id: 'chart', label: 'Helm Chart', sublabel: 'templates/*.yaml', kind: 'helm', x: 140, y: 140, status: 'active' },
              { id: 'vals', label: 'values-prod.yaml', sublabel: 'replicas: 5', kind: 'config', x: 140, y: 295, status: 'healthy' },
              { id: 'helm', label: 'Helm Engine', sublabel: 'Render + Diff', kind: 'controller', x: 410, y: 215, status: 'active' },
              { id: 'k8s', label: 'Cluster Release v3', sublabel: '12 K8s Objects', kind: 'apiserver', x: 660, y: 215, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'chart', to: 'helm', kind: 'request', animated: true },
              { id: 'e2', from: 'vals', to: 'helm', kind: 'sync', animated: true },
              { id: 'e3', from: 'helm', to: 'k8s', kind: 'reconcile', label: 'Atomic Apply', animated: true },
            ],
          },
          {
            id: 2,
            shortTitle: 'Kustomize',
            title: 'Patch clean base YAML per environment without templates',
            category: 'Architecture',
            paragraphs: [
              'Kustomize is built directly into kubectl (kubectl apply -k overlays/prod). You maintain valid, readable base YAML and apply small strategic-merge patches for dev, staging, and prod.',
              'Many teams pair Helm for third-party software (NGINX, Istio, Prometheus) and Kustomize + GitOps (Argo CD / Flux) for internal application deployments.',
            ],
            command: 'kubectl apply -k overlays/prod',
            metrics: [
              { label: 'Syntax', value: 'Pure YAML (No {{ }})', tone: 'good' },
              { label: 'Built-in', value: 'kubectl apply -k', tone: 'good' },
              { label: 'Structure', value: 'base/ + overlays/' },
              { label: 'GitOps', value: 'Argo CD / Flux Ready' },
            ],
            nodes: [
              { id: 'base', label: 'base/', sublabel: 'Valid Base YAML', kind: 'config', x: 165, y: 215, status: 'healthy' },
              { id: 'dev', label: 'overlays/staging', sublabel: 'replicas: 1', kind: 'config', x: 450, y: 130, status: 'idle' },
              { id: 'prod', label: 'overlays/prod', sublabel: 'replicas: 6 + HPA', kind: 'config', x: 450, y: 300, status: 'active' },
              { id: 'api', label: 'Production Cluster', sublabel: 'Synced by Argo CD', kind: 'apiserver', x: 685, y: 300, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'base', to: 'dev', kind: 'sync', dashed: true },
              { id: 'e2', from: 'base', to: 'prod', kind: 'request', label: 'Strategic Patch', animated: true },
              { id: 'e3', from: 'prod', to: 'api', kind: 'reconcile', animated: true },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'security-rbac',
    number: '08',
    title: 'Security & RBAC',
    level: 'Advanced',
    accentColor: '#DC2626',
    summary: 'API authentication, least-privilege RBAC (Role, ClusterRole, ServiceAccounts), SecurityContext hardening, and Pod Security Admission.',
    lessons: [
      {
        id: 'rbac-and-serviceaccounts',
        moduleId: 'security-rbac',
        title: 'RBAC: Roles, ClusterRoles & ServiceAccounts',
        subtitle: 'Enforce least-privilege access for both engineers and in-cluster Pods.',
        durationMin: 11,
        level: 'Intermediate',
        ckaDomain: 'Cluster Architecture',
        objectives: [
          'The RBAC triad: Subject (User/Group/ServiceAccount) + Role (Rules) + Binding',
          'Role/RoleBinding (namespaced) vs ClusterRole/ClusterRoleBinding (cluster-wide)',
          'Testing permissions instantaneously with kubectl auth can-i --as=...',
          'Hardening Pods with SecurityContext (runAsNonRoot, readOnlyRootFilesystem)',
        ],
        steps: [
          {
            id: 1,
            shortTitle: 'RBAC Triad',
            title: 'Who can perform which verbs on which API resources?',
            category: 'Security',
            paragraphs: [
              'RBAC in Kubernetes is strictly deny-by-default. To grant access, you create a Role (listing apiGroups, resources, and verbs like get, list, watch) and attach it to a User, Group, or Pod ServiceAccount using a RoleBinding.',
              'Use ClusterRole for cluster-scoped objects like Nodes or PersistentVolumes — or bind a reusable ClusterRole inside a single namespace via a RoleBinding!',
            ],
            keyIdea: 'Always verify RBAC immediately with kubectl auth can-i get pods --as=system:serviceaccount:default:ci-bot — it is your best friend on the CKA exam.',
            command: 'kubectl create role pod-reader --verb=get,list,watch --resource=pods && kubectl create rolebinding read-pods --role=pod-reader --user=alice',
            yaml: `apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  namespace: prod
  name: pod-reader
rules:
- apiGroups: [""]
  resources: ["pods", "pods/log"]
  verbs: ["get", "list", "watch"]`,
            metrics: [
              { label: 'Default Policy', value: 'Deny All', tone: 'good' },
              { label: 'alice -> get pods', value: 'yes', tone: 'good' },
              { label: 'alice -> delete', value: 'no (403 Forbidden)', tone: 'bad' },
              { label: 'Pod Identity', value: 'ServiceAccount JWT' },
            ],
            nodes: [
              { id: 'subj', label: 'User: alice', sublabel: 'Client X.509 Cert', kind: 'client', x: 140, y: 215, status: 'active' },
              { id: 'rb', label: 'RoleBinding', sublabel: 'read-pods (ns: prod)', kind: 'rbac', x: 395, y: 215, status: 'active' },
              { id: 'role', label: 'Role: pod-reader', sublabel: 'get, list, watch pods', kind: 'rbac', x: 650, y: 140, status: 'healthy' },
              { id: 'deny', label: 'DELETE /secrets', sublabel: '403 Forbidden', kind: 'apiserver', x: 650, y: 300, status: 'error' },
            ],
            edges: [
              { id: 'e1', from: 'subj', to: 'rb', kind: 'request', animated: true },
              { id: 'e2', from: 'rb', to: 'role', kind: 'reconcile', label: 'Allowed', animated: true },
              { id: 'e3', from: 'rb', to: 'deny', kind: 'blocked', label: 'Denied', dashed: true },
            ],
          },
          {
            id: 2,
            shortTitle: 'Pod Hardening',
            title: 'Lock down containers with SecurityContext & PSA',
            category: 'Security',
            paragraphs: [
              'If an attacker exploits your web app, running as root (UID 0) inside a container dramatically widens the blast radius. Always drop ALL Linux capabilities, forbid privilege escalation, and mount the root filesystem read-only.',
              'Cluster-wide Pod Security Admission (PSA) enforces the restricted profile at the namespace level using a single label: pod-security.kubernetes.io/enforce=restricted.',
            ],
            yaml: `securityContext:
  runAsNonRoot: true
  runAsUser: 10001
  readOnlyRootFilesystem: true
  allowPrivilegeEscalation: false
  capabilities:
    drop: ["ALL"]`,
            metrics: [
              { label: 'UID', value: '10001 (Non-Root)', tone: 'good' },
              { label: 'Root FS', value: 'Read-Only', tone: 'good' },
              { label: 'Capabilities', value: 'Drop ALL', tone: 'good' },
              { label: 'PSA Level', value: 'restricted', tone: 'good' },
            ],
            nodes: [
              { id: 'psa', label: 'Pod Security Admit', sublabel: 'enforce=restricted', kind: 'rbac', x: 170, y: 215, status: 'active' },
              { id: 'good', label: 'Hardened Pod', sublabel: 'UID 10001 · Drop ALL', kind: 'pod', x: 560, y: 135, status: 'healthy' },
              { id: 'bad', label: 'Privileged Pod', sublabel: 'privileged: true', kind: 'pod', x: 560, y: 295, status: 'error', annotation: 'Blocked at Admission' },
            ],
            edges: [
              { id: 'e1', from: 'psa', to: 'good', kind: 'reconcile', label: 'Admitted', animated: true },
              { id: 'e2', from: 'psa', to: 'bad', kind: 'blocked', label: 'Rejected', dashed: true },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'operations-cka',
    number: '09',
    title: 'Operations, Upgrades & CKA',
    level: 'Advanced',
    accentColor: '#059669',
    summary: 'Production cluster lifecycle: etcd backup & restore, zero-downtime kubeadm upgrades, node draining, and systematic CKA troubleshooting.',
    lessons: [
      {
        id: 'etcd-backup-and-upgrades',
        moduleId: 'operations-cka',
        title: 'etcd Backup/Restore & kubeadm Cluster Upgrades',
        subtitle: 'High-stakes CKA administrator workflows performed safely in production.',
        durationMin: 12,
        level: 'Advanced',
        ckaDomain: 'Cluster Architecture',
        objectives: [
          'Taking and verifying live etcd snapshots with client TLS certificates',
          'Restoring etcd to a clean data-dir and updating the static Pod manifest',
          'Safe minor-version cluster upgrades: control plane first, then drain & upgrade workers',
        ],
        steps: [
          {
            id: 1,
            shortTitle: 'etcd Snapshot',
            title: 'Back up the cluster brain with etcdctl',
            category: 'Storage',
            paragraphs: [
              'Every Deployment, Secret, and RBAC rule lives in etcd. Before any upgrade, capture a consistent snapshot using etcdctl with the CA, server cert, and server key paths found inside /etc/kubernetes/manifests/etcd.yaml.',
              'To restore after disaster, run etcdutl snapshot restore to a NEW directory (e.g. /var/lib/etcd-from-backup) and point etcd.yaml hostPath to the new directory so kubelet restarts etcd cleanly.',
            ],
            command: 'ETCDCTL_API=3 etcdctl --endpoints=https://127.0.0.1:2379 --cacert=/etc/kubernetes/pki/etcd/ca.crt --cert=/etc/kubernetes/pki/etcd/server.crt --key=/etc/kubernetes/pki/etcd/server.key snapshot save /opt/etcd-backup.db',
            metrics: [
              { label: 'Endpoint', value: '127.0.0.1:2379' },
              { label: 'Auth', value: 'mTLS Certs (PKI)', tone: 'good' },
              { label: 'Snapshot', value: '/opt/etcd-backup.db', tone: 'good' },
              { label: 'Restore Tool', value: 'etcdutl snapshot restore' },
            ],
            nodes: [
              { id: 'etcd', label: 'etcd Static Pod', sublabel: '/var/lib/etcd', kind: 'etcd', x: 185, y: 215, status: 'active' },
              { id: 'ctl', label: 'etcdctl snapshot', sublabel: 'mTLS verified', kind: 'client', x: 435, y: 215, status: 'active' },
              { id: 'bak', label: 'etcd-backup.db', sublabel: 'Verified Checksum', kind: 'volume', x: 665, y: 215, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'etcd', to: 'ctl', kind: 'mtls', label: 'Stream Snapshot', animated: true },
              { id: 'e2', from: 'ctl', to: 'bak', kind: 'sync', label: 'Save to Disk', animated: true },
            ],
          },
          {
            id: 2,
            shortTitle: 'kubeadm Upgrade',
            title: 'Drain -> Upgrade -> Uncordon one minor version at a time',
            category: 'Command',
            paragraphs: [
              'Kubernetes enforces strict version skew rules: upgrade ONE minor version at a time (e.g. 1.31 -> 1.32), upgrading the Control Plane before Worker Nodes.',
              'For each node: (1) kubectl drain <node> --ignore-daemonsets, (2) upgrade kubeadm, run kubeadm upgrade apply/node, upgrade kubelet & kubectl, restart kubelet, and (3) kubectl uncordon <node>.',
            ],
            keyIdea: 'Never skip minor versions (1.30 -> 1.32 is unsupported). Always drain before upgrading so workloads shift gracefully to healthy nodes.',
            command: 'kubectl drain worker-01 --ignore-daemonsets && kubeadm upgrade node && kubectl uncordon worker-01',
            metrics: [
              { label: 'Order', value: 'CP -> Workers', tone: 'good' },
              { label: 'Skew Policy', value: '+1 Minor Version' },
              { label: 'Drain Step', value: 'Evicts Pods Safely', tone: 'good' },
              { label: 'Final Step', value: 'kubectl uncordon', tone: 'good' },
            ],
            nodes: [
              { id: 'cp', label: 'Control Plane', sublabel: 'v1.31 -> v1.32 Done', kind: 'apiserver', x: 155, y: 215, status: 'healthy' },
              { id: 'w1', label: 'worker-01', sublabel: 'Cordoned · Upgrading', kind: 'node', x: 430, y: 140, status: 'warning', annotation: 'Pods evicted' },
              { id: 'w2', label: 'worker-02', sublabel: 'Serving Traffic', kind: 'node', x: 660, y: 295, status: 'healthy', annotation: 'Absorbed workload' },
            ],
            edges: [
              { id: 'e1', from: 'cp', to: 'w1', kind: 'sync', label: 'drain + upgrade', animated: true },
              { id: 'e2', from: 'w1', to: 'w2', kind: 'reconcile', label: 'Evicted Pods', animated: true },
            ],
          },
        ],
      },
      {
        id: 'systematic-troubleshooting',
        moduleId: 'operations-cka',
        title: 'Systematic Troubleshooting Playbook (30% of CKA)',
        subtitle: 'Diagnose CrashLoopBackOff, Pending Pods, broken Services, and NotReady Nodes in minutes.',
        durationMin: 12,
        level: 'Advanced',
        ckaDomain: 'Troubleshooting',
        objectives: [
          'The 4-step Pod triage checklist: get -> describe -> logs --previous -> exec',
          'Fixing ImagePullBackOff, CrashLoopBackOff, Pending, and CreateContainerConfigError',
          'Debugging a silent Service: selector mismatch vs targetPort vs NetworkPolicy',
          'Recovering a NotReady Worker Node (kubelet systemd, certs, containerd)',
        ],
        steps: [
          {
            id: 1,
            shortTitle: 'Pod Triage',
            title: 'Never guess — read Events and previous container logs',
            category: 'Failure',
            paragraphs: [
              'Every Pod failure tells you its exact root cause in two places: kubectl describe pod (Events at the bottom for scheduling, image pull, or volume errors) and kubectl logs <pod> --previous (stdout/stderr right before a crash).',
              'Pending means the scheduler could not place it (insufficient CPU, taint mismatch, or unbound PVC). CrashLoopBackOff means it started and exited non-zero (bad env var, wrong command, or failing livenessProbe).',
            ],
            command: 'kubectl describe pod broken-api && kubectl logs broken-api --previous',
            metrics: [
              { label: 'Pending', value: 'Scheduler / PVC', tone: 'warn' },
              { label: 'ImagePullBackOff', value: 'Tag / Registry Secret', tone: 'bad' },
              { label: 'CrashLoopBackOff', value: 'Check logs --previous', tone: 'bad' },
              { label: 'OOMKilled (137)', value: 'Raise memory limit', tone: 'bad' },
            ],
            nodes: [
              { id: 'pod', label: 'broken-api', sublabel: 'CrashLoopBackOff', kind: 'pod', x: 165, y: 215, status: 'error' },
              { id: 'desc', label: 'describe pod', sublabel: 'Check Events', kind: 'config', x: 430, y: 130, status: 'active' },
              { id: 'logs', label: 'logs --previous', sublabel: 'Check Exit Code', kind: 'config', x: 430, y: 300, status: 'active' },
              { id: 'fix', label: 'Patched Deployment', sublabel: 'Running 1/1', kind: 'pod', x: 675, y: 215, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'pod', to: 'desc', kind: 'sync', animated: true },
              { id: 'e2', from: 'pod', to: 'logs', kind: 'sync', animated: true },
              { id: 'e3', from: 'desc', to: 'fix', kind: 'reconcile', animated: true },
              { id: 'e4', from: 'logs', to: 'fix', kind: 'reconcile', animated: true },
            ],
          },
          {
            id: 2,
            shortTitle: 'Service & Node Fix',
            title: 'Trace empty Endpoints and broken Worker Nodes',
            category: 'Recap',
            paragraphs: [
              'If curl to a Service hangs or returns Connection Refused, run kubectl get endpoints <svc> first. If Endpoints is <none>, your Service selector labels do not match your Pod labels or Pods are failing readinessProbe.',
              'If a Node shows NotReady, SSH into the node and inspect systemctl status kubelet and journalctl -u kubelet -n 50 — nine times out of ten it is a stopped kubelet service, expired cert, or wrong kubeconfig path.',
            ],
            keyIdea: 'Troubleshooting is a binary search: Node -> Pod -> Container Logs -> Service Endpoints -> CoreDNS -> NetworkPolicy.',
            command: 'kubectl get endpoints web && journalctl -u kubelet -n 30',
            metrics: [
              { label: 'Empty Endpoints', value: 'Label / Probe mismatch', tone: 'warn' },
              { label: 'Node NotReady', value: 'systemctl status kubelet', tone: 'bad' },
              { label: 'DNS Fail', value: 'Check CoreDNS Pods', tone: 'warn' },
              { label: 'CKA Weight', value: '30% of Exam Score', tone: 'good' },
            ],
            nodes: [
              { id: 'svc', label: 'Service: web', sublabel: 'selector: app=web', kind: 'service', x: 165, y: 215, status: 'active' },
              { id: 'ep', label: 'EndpointSlice', sublabel: '10.244.1.9:8080', kind: 'config', x: 430, y: 215, status: 'healthy', annotation: 'Non-empty = matched!' },
              { id: 'node', label: 'Worker Node', sublabel: 'kubelet: active', kind: 'node', x: 665, y: 215, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'svc', to: 'ep', kind: 'sync', label: 'Check first', animated: true },
              { id: 'e2', from: 'ep', to: 'node', kind: 'reconcile', label: 'Healthy Route', animated: true },
            ],
          },
        ],
      },
    ],
  },
];
