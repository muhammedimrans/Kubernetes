import type { CourseModule } from '../../types/k8s';

export const part1Modules: CourseModule[] = [
  {
    id: 'foundations',
    number: '01',
    title: 'Foundations & Docker',
    level: 'Beginner',
    accentColor: '#4F772D',
    summary: 'From single Docker containers to why production systems need Kubernetes orchestration and declarative reconciliation.',
    lessons: [
      {
        id: 'docker-to-k8s',
        moduleId: 'foundations',
        title: 'From Docker Containers to Kubernetes',
        subtitle: 'Why running containers on one host breaks at scale — and how orchestration solves it.',
        durationMin: 8,
        level: 'Beginner',
        ckaDomain: 'Cluster Architecture',
        objectives: [
          'How containers isolate processes with Linux namespaces and cgroups',
          'Why manual docker run fails when a server crashes at 3 AM',
          'How Kubernetes replaces imperative scripts with a declarative control loop',
          'The shift from single-host containers to multi-node Pods',
        ],
        steps: [
          {
            id: 1,
            shortTitle: 'Single Container',
            title: 'One Docker container on one laptop',
            category: 'Problem',
            paragraphs: [
              'Every Kubernetes journey starts with containers. When you run docker run -p 8080:80 nginx, the Linux kernel isolates the process using namespaces (PID, network, mount) and limits CPU/RAM with cgroups.',
              'That works great for one app on one server. The trouble begins the moment real traffic arrives and your single host becomes a single point of failure.',
            ],
            keyIdea: 'Docker packages and runs a single container well; Kubernetes coordinates hundreds of containers across a fleet of machines.',
            command: 'docker run -d --name shop -p 8080:80 nginx:1.27',
            yaml: `# Imperative Docker approach (no self-healing across nodes)
docker run -d \\
  --name shop-web \\
  --restart always \\
  -p 8080:80 \\
  nginx:1.27`,
            metrics: [
              { label: 'Hosts', value: '1 VM' },
              { label: 'Replicas', value: '1 container' },
              { label: 'Self-Heal', value: 'Host-only', tone: 'warn' },
              { label: 'Zero-Downtime', value: 'Manual', tone: 'bad' },
            ],
            nodes: [
              { id: 'user', label: 'Developer', sublabel: 'docker CLI', kind: 'client', x: 180, y: 215, status: 'active' },
              { id: 'host1', label: 'Linux Host 1', sublabel: 'containerd + nginx', kind: 'node', x: 520, y: 215, status: 'healthy', annotation: 'namespaces + cgroups' },
            ],
            edges: [
              { id: 'e1', from: 'user', to: 'host1', kind: 'request', label: 'docker run :8080', animated: true },
            ],
          },
          {
            id: 2,
            shortTitle: 'Host Crash',
            title: 'When the machine dies, traffic drops to zero',
            category: 'Failure',
            paragraphs: [
              'Even with --restart always, Docker can only restart a container if the host kernel is still alive. If the VM loses power, fills its disk, or drops off the network, every user sees a 502 error.',
              'You also have no automated bin-packing across spare machines, no rolling upgrades, and no built-in service discovery.',
            ],
            whatChanged: [
              'Host 1 went offline — shop container unreachable',
              'Manual SSH intervention required to start a replacement on Host 2',
            ],
            metrics: [
              { label: 'Hosts', value: '0 / 1 Ready', tone: 'bad' },
              { label: 'Replicas', value: '0 running', tone: 'bad' },
              { label: 'Error Rate', value: '100% 502', tone: 'bad' },
              { label: 'Recovery', value: 'Manual SSH', tone: 'bad' },
            ],
            nodes: [
              { id: 'user', label: 'Users', sublabel: 'HTTPS traffic', kind: 'client', x: 170, y: 215, status: 'warning' },
              { id: 'host1', label: 'Linux Host 1', sublabel: 'KERNEL PANIC', kind: 'node', x: 510, y: 215, status: 'error', annotation: 'Single point of failure' },
            ],
            edges: [
              { id: 'e1', from: 'user', to: 'host1', kind: 'blocked', label: 'Connection refused', dashed: true },
            ],
          },
          {
            id: 3,
            shortTitle: 'Desired State',
            title: 'Declare what you want, not how to click it',
            category: 'Architecture',
            paragraphs: [
              'Kubernetes flips the model to declarative state. Instead of SSHing into servers, you submit a YAML manifest to the Control Plane saying: "Keep 3 replicas of shop-web running at all times."',
              'The Control Plane persists that specification in etcd and continuously compares desired state against actual cluster reality.',
            ],
            keyIdea: 'A Kubernetes controller is an infinite reconciliation loop: Observe actual state -> Diff against desired state -> Act to close the gap.',
            command: 'kubectl apply -f shop-deployment.yaml',
            yaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop-web
spec:
  replicas: 3
  selector:
    matchLabels:
      app: shop-web
  template:
    metadata:
      labels:
        app: shop-web
    spec:
      containers:
      - name: nginx
        image: nginx:1.27`,
            metrics: [
              { label: 'Desired', value: '3 Pods', tone: 'good' },
              { label: 'Actual', value: '3 / 3 Ready', tone: 'good' },
              { label: 'Worker Nodes', value: '3 Ready', tone: 'good' },
              { label: 'Loop', value: 'Reconciling', tone: 'good' },
            ],
            nodes: [
              { id: 'cli', label: 'kubectl', sublabel: 'apply -f deploy.yaml', kind: 'client', x: 120, y: 215, status: 'active' },
              { id: 'cp', label: 'Control Plane', sublabel: 'API + etcd + Scheduler', kind: 'apiserver', x: 380, y: 215, status: 'active', annotation: 'Desired: 3 replicas' },
              { id: 'w1', label: 'Worker 1', sublabel: 'shop-web-a1', kind: 'pod', x: 645, y: 74, status: 'healthy' },
              { id: 'w2', label: 'Worker 2', sublabel: 'shop-web-b2', kind: 'pod', x: 645, y: 205, status: 'healthy' },
              { id: 'w3', label: 'Worker 3', sublabel: 'shop-web-c3', kind: 'pod', x: 645, y: 336, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'cli', to: 'cp', kind: 'request', label: 'POST Deployment', animated: true },
              { id: 'e2', from: 'cp', to: 'w1', kind: 'reconcile', animated: true },
              { id: 'e3', from: 'cp', to: 'w2', kind: 'reconcile', animated: true },
              { id: 'e4', from: 'cp', to: 'w3', kind: 'reconcile', animated: true },
            ],
          },
          {
            id: 4,
            shortTitle: 'Auto Self-Heal',
            title: 'A worker fails — Kubernetes heals in seconds',
            category: 'Reconcile',
            paragraphs: [
              'If Worker 2 crashes, the Node Controller marks it NotReady after the node-monitor-grace-period. Immediately, the ReplicaSet Controller notices actual pods (2) < desired pods (3).',
              'The Scheduler places a brand-new replacement Pod onto Worker 3 with zero human intervention, while Services stop sending traffic to the dead endpoint.',
            ],
            whatChanged: [
              'Worker 2 marked NotReady — Pod shop-web-b2 evicted',
              'Scheduler placed replacement Pod shop-web-d4 on Worker 3',
              'Desired state 3/3 restored automatically',
            ],
            command: 'kubectl get pods -o wide',
            metrics: [
              { label: 'Desired', value: '3 Pods', tone: 'good' },
              { label: 'Actual', value: '3 / 3 Ready', tone: 'good' },
              { label: 'Worker 2', value: 'NotReady', tone: 'bad' },
              { label: 'Recovery', value: 'Automatic', tone: 'good' },
            ],
            nodes: [
              { id: 'cp', label: 'Control Plane', sublabel: 'ReplicaSet Controller', kind: 'controller', x: 240, y: 215, status: 'active', annotation: '2 != 3 -> schedule new Pod' },
              { id: 'w1', label: 'Worker 1', sublabel: 'shop-web-a1', kind: 'pod', x: 590, y: 74, status: 'healthy' },
              { id: 'w2', label: 'Worker 2', sublabel: 'NODE OFFLINE', kind: 'node', x: 590, y: 205, status: 'error' },
              { id: 'w3', label: 'Worker 3', sublabel: 'shop-web-c3 + d4', kind: 'pod', x: 590, y: 336, status: 'healthy', annotation: '+1 rescheduled pod' },
            ],
            edges: [
              { id: 'e1', from: 'cp', to: 'w2', kind: 'blocked', label: 'Heartbeat lost', dashed: true },
              { id: 'e2', from: 'cp', to: 'w3', kind: 'reconcile', label: 'Schedule d4', animated: true },
              { id: 'e3', from: 'cp', to: 'w1', kind: 'sync', dashed: true },
            ],
          },
          {
            id: 5,
            shortTitle: 'Recap',
            title: 'The Kubernetes mental model',
            category: 'Recap',
            paragraphs: [
              'Every feature you will learn in this course — Deployments, Services, Ingress, Istio, Volumes, RBAC — builds on one foundation: an API server backed by etcd, reconciled by specialized controllers.',
              'Next, we will trace a single kubectl apply command hop by hop inside the Control Plane.',
            ],
            keyIdea: 'Never fight Kubernetes imperatively. Write declarative YAML, commit it to Git, and let controllers keep reality aligned with intent.',
            metrics: [
              { label: 'Model', value: 'Declarative', tone: 'good' },
              { label: 'Unit', value: 'Pod', tone: 'good' },
              { label: 'State Store', value: 'etcd', tone: 'good' },
              { label: 'Next', value: 'Request Lifecycle', tone: 'neutral' },
            ],
            nodes: [
              { id: 'yaml', label: 'YAML Manifest', sublabel: 'Desired State', kind: 'config', x: 145, y: 215, status: 'active' },
              { id: 'api', label: 'API + etcd', sublabel: 'Source of Truth', kind: 'etcd', x: 400, y: 215, status: 'active' },
              { id: 'fleet', label: 'Worker Fleet', sublabel: 'Actual Running Pods', kind: 'node', x: 655, y: 215, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'yaml', to: 'api', kind: 'request', label: 'kubectl apply', animated: true },
              { id: 'e2', from: 'api', to: 'fleet', kind: 'reconcile', label: 'Control Loop', animated: true },
            ],
          },
        ],
      },
      {
        id: 'kubectl-apply-lifecycle',
        moduleId: 'foundations',
        title: 'How kubectl apply Travels Through the Cluster',
        subtitle: 'Follow one YAML manifest hop by hop from your terminal to a running container.',
        durationMin: 10,
        level: 'Beginner',
        ckaDomain: 'Cluster Architecture',
        objectives: [
          'What kube-apiserver checks before accepting a manifest (AuthN, AuthZ, Admission)',
          'Why etcd is the only component that persists cluster state',
          'How Informers and Watch streams replace polling between components',
          'How kube-scheduler, kubelet, and containerd coordinate to launch a Pod',
        ],
        steps: [
          {
            id: 1,
            shortTitle: 'API Gate',
            title: 'kubectl sends signed HTTPS JSON to kube-apiserver',
            category: 'Command',
            paragraphs: [
              'When you run kubectl apply -f pod.yaml, kubectl reads ~/.kube/config, converts your YAML to JSON, and sends an HTTPS POST to kube-apiserver on port 6443.',
              'The API server runs a four-stage pipeline: Authentication (who are you?), Authorization (RBAC check), Mutating/Validating Admission Controllers (inject defaults or Istio sidecars), and schema validation.',
            ],
            keyIdea: 'Every single interaction in Kubernetes — human CLI, Scheduler, Kubelet, or Controller — talks ONLY to kube-apiserver.',
            command: 'kubectl apply -f api-pod.yaml',
            yaml: `apiVersion: v1
kind: Pod
metadata:
  name: payment-api
  labels:
    app: payment
spec:
  containers:
  - name: api
    image: ghcr.io/acme/payment:2.1
    ports:
    - containerPort: 8080`,
            metrics: [
              { label: 'AuthN/RBAC', value: 'Allowed', tone: 'good' },
              { label: 'Admission', value: 'Validated', tone: 'good' },
              { label: 'Pod Phase', value: 'Pending', tone: 'warn' },
              { label: 'Node', value: '<unassigned>' },
            ],
            nodes: [
              { id: 'cli', label: 'kubectl', sublabel: '~/.kube/config cert', kind: 'client', x: 165, y: 215, status: 'active' },
              { id: 'api', label: 'kube-apiserver', sublabel: 'AuthN -> RBAC -> Admit', kind: 'apiserver', x: 520, y: 215, status: 'active', annotation: 'HTTPS :6443' },
            ],
            edges: [
              { id: 'e1', from: 'cli', to: 'api', kind: 'request', label: 'POST /api/v1/pods', animated: true },
            ],
          },
          {
            id: 2,
            shortTitle: 'Write etcd',
            title: 'kube-apiserver persists the Pod spec in etcd',
            category: 'Storage',
            paragraphs: [
              'Once admission passes, kube-apiserver writes the Pod object into etcd using Raft consensus so it survives control-plane crashes.',
              'Only after etcd commits the write does kube-apiserver return HTTP 201 Created to your terminal. Notice the Pod still has spec.nodeName: "" — nothing is running yet!',
            ],
            whatChanged: [
              '+ Key /registry/pods/default/payment-api written to etcd',
              '+ Pod status initialized to Pending',
            ],
            metrics: [
              { label: 'etcd Raft', value: 'Committed', tone: 'good' },
              { label: 'Pod Phase', value: 'Pending', tone: 'warn' },
              { label: 'Node', value: 'None yet' },
              { label: 'HTTP Reply', value: '201 Created', tone: 'good' },
            ],
            nodes: [
              { id: 'cli', label: 'kubectl', sublabel: 'pod/payment-api created', kind: 'client', x: 120, y: 215, status: 'healthy' },
              { id: 'api', label: 'kube-apiserver', sublabel: 'Stateless Gateway', kind: 'apiserver', x: 390, y: 215, status: 'active' },
              { id: 'etcd', label: 'etcd Cluster', sublabel: 'Raft Key-Value Store', kind: 'etcd', x: 650, y: 215, status: 'healthy', annotation: 'Single source of truth' },
            ],
            edges: [
              { id: 'e1', from: 'api', to: 'etcd', kind: 'sync', label: 'gRPC Put + Quorum', animated: true },
              { id: 'e2', from: 'api', to: 'cli', kind: 'reconcile', label: '201 Created', dashed: true },
            ],
          },
          {
            id: 3,
            shortTitle: 'Schedule',
            title: 'kube-scheduler filters and scores worker nodes',
            category: 'Reconcile',
            paragraphs: [
              'kube-scheduler maintains an open Watch stream to kube-apiserver for Pods with an empty nodeName. The instant payment-api appears, the scheduler runs two phases: Filtering (enough CPU/RAM, matches taints/tolerations & nodeSelector) and Scoring (spread pods evenly, balance free resources).',
              'It picks worker-02 and sends a Binding object back to kube-apiserver, which updates spec.nodeName = "worker-02" in etcd.',
            ],
            whatChanged: [
              '+ Filtered 3 nodes -> 2 feasible candidates',
              '+ Scored worker-02 highest (84 pts) -> bound Pod',
            ],
            metrics: [
              { label: 'Filter Phase', value: '2 / 3 fit', tone: 'good' },
              { label: 'Top Score', value: 'worker-02 (84)', tone: 'good' },
              { label: 'Pod Phase', value: 'Scheduled', tone: 'warn' },
              { label: 'Binding', value: 'Written to etcd', tone: 'good' },
            ],
            nodes: [
              { id: 'api', label: 'kube-apiserver', sublabel: 'Watch Stream', kind: 'apiserver', x: 220, y: 215, status: 'active' },
              { id: 'etcd', label: 'etcd', sublabel: 'nodeName: worker-02', kind: 'etcd', x: 220, y: 340, status: 'healthy' },
              { id: 'sched', label: 'kube-scheduler', sublabel: 'Filter -> Score -> Bind', kind: 'scheduler', x: 560, y: 150, status: 'active', annotation: 'Winner: worker-02' },
              { id: 'w2', label: 'worker-02', sublabel: 'Selected Host', kind: 'node', x: 560, y: 310, status: 'idle' },
            ],
            edges: [
              { id: 'e1', from: 'api', to: 'sched', kind: 'sync', label: 'Watch: unscheduled Pod', animated: true },
              { id: 'e2', from: 'sched', to: 'api', kind: 'request', label: 'Bind -> worker-02', animated: true },
              { id: 'e3', from: 'api', to: 'etcd', kind: 'reconcile', animated: true },
            ],
          },
          {
            id: 4,
            shortTitle: 'Kubelet + CRI',
            title: 'kubelet pulls the image and starts the container',
            category: 'Architecture',
            paragraphs: [
              'The kubelet agent on worker-02 watches kube-apiserver for Pods bound to its hostname. Seeing payment-api, kubelet calls the Container Runtime Interface (CRI — typically containerd or CRI-O) to pull ghcr.io/acme/payment:2.1.',
              'Simultaneously, kubelet invokes the CNI plugin (Calico or Cilium) to attach a virtual ethernet interface and assign a unique cluster Pod IP (10.244.2.15).',
            ],
            whatChanged: [
              '+ containerd pulled image and started container process',
              '+ CNI allocated Pod IP 10.244.2.15',
              '+ kubelet reported status.phase = Running to API server',
            ],
            command: 'kubectl describe pod payment-api',
            metrics: [
              { label: 'Runtime', value: 'containerd (CRI)', tone: 'good' },
              { label: 'Pod IP', value: '10.244.2.15', tone: 'good' },
              { label: 'Pod Phase', value: 'Running (1/1)', tone: 'good' },
              { label: 'Start Time', value: '1.8 sec', tone: 'good' },
            ],
            nodes: [
              { id: 'api', label: 'kube-apiserver', sublabel: 'Status: Running', kind: 'apiserver', x: 145, y: 215, status: 'healthy' },
              { id: 'kubelet', label: 'kubelet', sublabel: 'worker-02 agent', kind: 'node', x: 400, y: 215, status: 'active', annotation: 'CRI + CNI + Probes' },
              { id: 'pod', label: 'payment-api', sublabel: '10.244.2.15 :8080', kind: 'pod', x: 655, y: 215, status: 'healthy', annotation: 'Container Running' },
            ],
            edges: [
              { id: 'e1', from: 'api', to: 'kubelet', kind: 'sync', label: 'Watch: PodSpec', animated: true },
              { id: 'e2', from: 'kubelet', to: 'pod', kind: 'reconcile', label: 'CRI RunPodSandbox', animated: true },
            ],
          },
          {
            id: 5,
            shortTitle: 'Traffic Ready',
            title: 'kube-proxy updates node routing rules across the fleet',
            category: 'Traffic',
            paragraphs: [
              'Once payment-api passes its readinessProbe, the EndpointSlice Controller adds 10.244.2.15:8080 to the Service endpoints list.',
              'kube-proxy on every worker node watches EndpointSlices and updates iptables/IPVS (or eBPF in Cilium) so any request to the payment Service immediately reaches the new Pod.',
            ],
            keyIdea: 'No component pushes imperative commands to another. Everything communicates asynchronously through API server Watch events and etcd state.',
            metrics: [
              { label: 'Readiness', value: '200 OK', tone: 'good' },
              { label: 'EndpointSlice', value: '10.244.2.15:8080', tone: 'good' },
              { label: 'kube-proxy', value: 'Rules Synced', tone: 'good' },
              { label: 'Total Time', value: '~2.1 sec', tone: 'good' },
            ],
            nodes: [
              { id: 'api', label: 'kube-apiserver', sublabel: 'EndpointSlice Ready', kind: 'apiserver', x: 160, y: 140, status: 'healthy' },
              { id: 'svc', label: 'Service: payment', sublabel: 'ClusterIP 10.96.42.8', kind: 'service', x: 410, y: 220, status: 'active' },
              { id: 'pod', label: 'payment-api', sublabel: '10.244.2.15 :8080', kind: 'pod', x: 655, y: 220, status: 'healthy' },
              { id: 'client', label: 'Frontend Pod', sublabel: 'curl http://payment', kind: 'client', x: 160, y: 310, status: 'active' },
            ],
            edges: [
              { id: 'e1', from: 'api', to: 'svc', kind: 'sync', label: 'Sync Endpoints', animated: true },
              { id: 'e2', from: 'client', to: 'svc', kind: 'request', label: 'TCP :80', animated: true },
              { id: 'e3', from: 'svc', to: 'pod', kind: 'reconcile', label: 'DNAT -> :8080', animated: true },
            ],
          },
        ],
      },
      {
        id: 'yaml-and-namespaces',
        moduleId: 'foundations',
        title: 'YAML Anatomy, Labels & Namespaces',
        subtitle: 'Master the four mandatory YAML fields, label selectors, and multi-tenant namespace isolation.',
        durationMin: 8,
        level: 'Beginner',
        ckaDomain: 'Workloads & Scheduling',
        objectives: [
          'The 4 top-level keys of every Kubernetes object: apiVersion, kind, metadata, spec',
          'How Labels and Selectors loosely couple Services, Deployments, and NetworkPolicies',
          'Logical cluster partitioning using Namespaces, ResourceQuotas, and LimitRanges',
          'Fast CKA imperative YAML generation with --dry-run=client -o yaml',
        ],
        steps: [
          {
            id: 1,
            shortTitle: '4 Core Keys',
            title: 'Every Kubernetes manifest shares one blueprint',
            category: 'Architecture',
            paragraphs: [
              'Whether you define a Pod, Deployment, Ingress, or Istio VirtualService, every object starts with four top-level fields: apiVersion (API group + version), kind (resource schema), metadata (name, namespace, labels), and spec (desired state).',
              'Kubernetes itself maintains a fifth section — status — which is read-only for users and continuously updated by controllers.',
            ],
            keyIdea: 'You write spec (intent). Controllers write status (observed truth). Never hand-edit status.',
            command: 'kubectl create deploy web --image=nginx:1.27 --dry-run=client -o yaml > deploy.yaml',
            yaml: `apiVersion: apps/v1        # 1. API Group & Version
kind: Deployment           # 2. Resource Type
metadata:                  # 3. Identity & Labels
  name: web
  namespace: prod
  labels:
    tier: frontend
    env: production
spec:                      # 4. Desired State
  replicas: 3
  selector:
    matchLabels:
      app: web`,
            metrics: [
              { label: 'Required Keys', value: '4 top-level' },
              { label: 'User Owned', value: 'spec', tone: 'good' },
              { label: 'System Owned', value: 'status' },
              { label: 'CKA Tip', value: '--dry-run=client', tone: 'good' },
            ],
            nodes: [
              { id: 'meta', label: 'apiVersion + kind', sublabel: 'apps/v1 Deployment', kind: 'config', x: 185, y: 155, status: 'active' },
              { id: 'labels', label: 'metadata.labels', sublabel: 'app=web, tier=frontend', kind: 'config', x: 185, y: 295, status: 'healthy' },
              { id: 'spec', label: 'spec vs status', sublabel: 'Desired vs Observed', kind: 'apiserver', x: 560, y: 225, status: 'active', annotation: 'Validated by OpenAPI schema' },
            ],
            edges: [
              { id: 'e1', from: 'meta', to: 'spec', kind: 'request', animated: true },
              { id: 'e2', from: 'labels', to: 'spec', kind: 'sync', animated: true },
            ],
          },
          {
            id: 2,
            shortTitle: 'Label Selectors',
            title: 'Labels are the glue connecting everything in Kubernetes',
            category: 'Traffic',
            paragraphs: [
              'Pods are ephemeral — their names and IPs change on every restart. Instead of hardcoding Pod names, Kubernetes uses key-value Labels (app: checkout, version: v2) and Selectors to match groups dynamically.',
              'Services route to Pods matching selector labels, ReplicaSets count Pods matching selector labels, and NetworkPolicies allow or block Pods by label.',
            ],
            whatChanged: [
              '+ Service selector app=checkout matched 2 Pods automatically',
              '+ Canary Pod with version=v2 isolated for weighted routing',
            ],
            command: 'kubectl get pods -l app=checkout --show-labels',
            metrics: [
              { label: 'Selector', value: 'app=checkout', tone: 'good' },
              { label: 'Matched Pods', value: '2 / 3 Pods', tone: 'good' },
              { label: 'Coupling', value: 'Loose & Dynamic', tone: 'good' },
              { label: 'Annotations', value: 'Non-identifying meta' },
            ],
            nodes: [
              { id: 'svc', label: 'Service Selector', sublabel: 'match: app=checkout', kind: 'service', x: 185, y: 215, status: 'active' },
              { id: 'p1', label: 'Pod A', sublabel: 'app=checkout, v1', kind: 'pod', x: 560, y: 110, status: 'healthy' },
              { id: 'p2', label: 'Pod B', sublabel: 'app=checkout, v2', kind: 'pod', x: 560, y: 215, status: 'healthy' },
              { id: 'p3', label: 'Pod C', sublabel: 'app=analytics', kind: 'pod', x: 560, y: 325, status: 'dim', annotation: 'Not matched' },
            ],
            edges: [
              { id: 'e1', from: 'svc', to: 'p1', kind: 'request', label: 'Match', animated: true },
              { id: 'e2', from: 'svc', to: 'p2', kind: 'request', label: 'Match', animated: true },
              { id: 'e3', from: 'svc', to: 'p3', kind: 'blocked', label: 'Ignored', dashed: true },
            ],
          },
          {
            id: 3,
            shortTitle: 'Namespaces',
            title: 'Virtual clusters inside one physical cluster',
            category: 'Security',
            paragraphs: [
              'Namespaces scope resource names, RBAC permissions, and CPU/memory quotas. Default clusters ship with default, kube-system (control plane & CNI), kube-public, and kube-node-lease.',
              'Services inside different namespaces talk via FQDN: <service>.<namespace>.svc.cluster.local. Attach a ResourceQuota to stop a staging team from starving production.',
            ],
            command: 'kubectl create ns staging && kubectl config set-context --current --namespace=staging',
            yaml: `apiVersion: v1
kind: ResourceQuota
metadata:
  name: staging-quota
  namespace: staging
spec:
  hard:
    pods: "20"
    requests.cpu: "4"
    limits.memory: "8Gi"`,
            metrics: [
              { label: 'Namespaces', value: 'prod / staging / sys' },
              { label: 'DNS FQDN', value: 'svc.ns.svc.cluster.local' },
              { label: 'CPU Cap', value: '4 cores (staging)', tone: 'good' },
              { label: 'Cluster-Scoped', value: 'Nodes, PVs, ClusterRole' },
            ],
            nodes: [
              { id: 'ns1', label: 'ns: prod', sublabel: 'Quota: 32 vCPU', kind: 'node', x: 185, y: 215, status: 'healthy' },
              { id: 'ns2', label: 'ns: staging', sublabel: 'Quota: 4 vCPU', kind: 'node', x: 430, y: 215, status: 'active' },
              { id: 'ns3', label: 'ns: kube-system', sublabel: 'CoreDNS, CNI, Proxy', kind: 'apiserver', x: 665, y: 215, status: 'warning' },
            ],
            edges: [
              { id: 'e1', from: 'ns2', to: 'ns1', kind: 'sync', label: 'db.prod.svc.cluster.local', dashed: true },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'architecture',
    number: '02',
    title: 'Cluster Architecture',
    level: 'Beginner',
    accentColor: '#2563EB',
    summary: 'Deep dive into Control Plane brains, etcd Raft consensus, Worker Node internals, and multi-master High Availability.',
    lessons: [
      {
        id: 'control-plane-internals',
        moduleId: 'architecture',
        title: 'Control Plane & etcd Raft Consensus',
        subtitle: 'Inside kube-apiserver, etcd, kube-scheduler, kube-controller-manager, and cloud-controller-manager.',
        durationMin: 11,
        level: 'Beginner',
        ckaDomain: 'Cluster Architecture',
        objectives: [
          'Exact responsibilities of each of the 5 Control Plane processes',
          'Why etcd requires an odd number of members (3 or 5) for Raft quorum',
          'How kube-controller-manager bundles 30+ reconciliation loops into one binary',
          'High-Availability stacked vs external etcd topologies',
        ],
        steps: [
          {
            id: 1,
            shortTitle: '5 Components',
            title: 'The Control Plane is a hub-and-spoke system',
            category: 'Architecture',
            paragraphs: [
              'The Control Plane makes global decisions about the cluster. kube-apiserver sits at the center as a horizontally scalable stateless REST front-end.',
              'Around it orbit etcd (persistent store), kube-scheduler (Pod placement), kube-controller-manager (Node, ReplicaSet, Job, EndpointSlice controllers), and cloud-controller-manager (AWS/GCP/Azure LoadBalancers & Volumes).',
            ],
            keyIdea: 'Control Plane components never talk directly to each other — every component talks solely to kube-apiserver.',
            command: 'kubectl get pods -n kube-system',
            metrics: [
              { label: 'API Port', value: '6443 / TCP' },
              { label: 'etcd Ports', value: '2379 & 2380' },
              { label: 'HA Quorum', value: 'floor(N/2) + 1', tone: 'good' },
              { label: 'Static Pods', value: '/etc/kubernetes/manifests' },
            ],
            nodes: [
              { id: 'api', label: 'kube-apiserver', sublabel: 'Hub (:6443)', kind: 'apiserver', x: 400, y: 210, status: 'active' },
              { id: 'etcd', label: 'etcd', sublabel: 'Raft KV (:2379)', kind: 'etcd', x: 400, y: 355, status: 'healthy' },
              { id: 'sched', label: 'kube-scheduler', sublabel: 'Filter & Score', kind: 'scheduler', x: 155, y: 120, status: 'healthy' },
              { id: 'cm', label: 'Controller Manager', sublabel: '30+ Reconcilers', kind: 'controller', x: 645, y: 120, status: 'healthy' },
              { id: 'ccm', label: 'Cloud Controller', sublabel: 'LB & Node Routes', kind: 'service', x: 645, y: 300, status: 'idle' },
            ],
            edges: [
              { id: 'e1', from: 'api', to: 'etcd', kind: 'sync', label: 'Only writer', animated: true },
              { id: 'e2', from: 'sched', to: 'api', kind: 'request', animated: true },
              { id: 'e3', from: 'cm', to: 'api', kind: 'reconcile', animated: true },
              { id: 'e4', from: 'ccm', to: 'api', kind: 'sync', dashed: true },
            ],
          },
          {
            id: 2,
            shortTitle: 'etcd Quorum',
            title: 'Why 3 etcd nodes beat 2 etcd nodes',
            category: 'Storage',
            paragraphs: [
              'etcd uses the Raft consensus algorithm: a write succeeds only when a majority quorum of (N/2)+1 members acknowledge it. In a 3-node cluster, quorum is 2 — you can lose 1 node safely.',
              'In a 2-node cluster, quorum is STILL 2! Losing 1 node breaks the entire cluster, giving you worse availability than 1 node. Production HA clusters always run 3 or 5 etcd peers.',
            ],
            whatChanged: [
              'Quorum math: 3 nodes tolerate 1 failure; 5 nodes tolerate 2 failures',
              'Split-brain prevented because two halves can never both hold a majority',
            ],
            command: 'ETCDCTL_API=3 etcdctl endpoint status --write-out=table',
            metrics: [
              { label: 'Members', value: '3 etcd peers', tone: 'good' },
              { label: 'Quorum Needed', value: '2 / 3 ACKs', tone: 'good' },
              { label: 'Fault Tolerance', value: '1 node loss', tone: 'good' },
              { label: 'Encryption', value: 'TLS + KMS at rest' },
            ],
            nodes: [
              { id: 'e1', label: 'etcd-1 (Leader)', sublabel: 'Term 14 · WAL', kind: 'etcd', x: 400, y: 115, status: 'active', annotation: 'Handles all writes' },
              { id: 'e2', label: 'etcd-2 (Follower)', sublabel: 'ACK committed', kind: 'etcd', x: 195, y: 310, status: 'healthy' },
              { id: 'e3', label: 'etcd-3 (Follower)', sublabel: 'ACK committed', kind: 'etcd', x: 605, y: 310, status: 'healthy' },
            ],
            edges: [
              { id: 'a', from: 'e1', to: 'e2', kind: 'sync', label: 'AppendEntries', animated: true },
              { id: 'b', from: 'e1', to: 'e3', kind: 'sync', label: 'AppendEntries', animated: true },
            ],
          },
          {
            id: 3,
            shortTitle: 'Leader Election',
            title: 'Active-Active API servers, Active-Standby controllers',
            category: 'Reconcile',
            paragraphs: [
              'In an HA cluster with 3 Control Plane nodes behind a Load Balancer, all 3 kube-apiserver instances serve traffic concurrently because they are stateless.',
              'However, only ONE kube-scheduler and ONE kube-controller-manager should act at a time to avoid duplicate Pod scheduling. They acquire a Lease object in kube-system to elect an active leader.',
            ],
            metrics: [
              { label: 'API Servers', value: '3 / 3 Active', tone: 'good' },
              { label: 'Scheduler', value: '1 Leader + 2 Standby', tone: 'good' },
              { label: 'Lease Renew', value: 'Every 2s' },
              { label: 'Failover', value: '< 15s', tone: 'good' },
            ],
            nodes: [
              { id: 'lb', label: 'HA Load Balancer', sublabel: ':6443 VIP', kind: 'ingress', x: 145, y: 215, status: 'active' },
              { id: 'cp1', label: 'CP Node 1', sublabel: 'API Active · Leader', kind: 'apiserver', x: 455, y: 74, status: 'healthy' },
              { id: 'cp2', label: 'CP Node 2', sublabel: 'API Active · Standby', kind: 'apiserver', x: 455, y: 205, status: 'healthy' },
              { id: 'cp3', label: 'CP Node 3', sublabel: 'API Active · Standby', kind: 'apiserver', x: 455, y: 336, status: 'healthy' },
              { id: 'lease', label: 'Lease Lock', sublabel: 'kube-system', kind: 'etcd', x: 690, y: 215, status: 'active' },
            ],
            edges: [
              { id: 'e1', from: 'lb', to: 'cp1', kind: 'request', animated: true },
              { id: 'e2', from: 'lb', to: 'cp2', kind: 'request', animated: true },
              { id: 'e3', from: 'lb', to: 'cp3', kind: 'request', animated: true },
              { id: 'e4', from: 'cp1', to: 'lease', kind: 'reconcile', label: 'Holds Lease', animated: true },
            ],
          },
        ],
      },
      {
        id: 'worker-node-internals',
        moduleId: 'architecture',
        title: 'Worker Node Anatomy: kubelet, CRI & kube-proxy',
        subtitle: 'What runs on every worker machine to turn YAML specs into live Linux processes.',
        durationMin: 9,
        level: 'Beginner',
        ckaDomain: 'Cluster Architecture',
        objectives: [
          'How kubelet manages Pod lifecycles and reports Node conditions',
          'Why Kubernetes removed dockershim in favor of CRI (containerd / CRI-O)',
          'How the pause container creates shared network & IPC namespaces for a Pod',
          'How kube-proxy programs iptables, IPVS, or eBPF datapaths',
        ],
        steps: [
          {
            id: 1,
            shortTitle: 'Node Agents',
            title: 'Three core components on every Worker Node',
            category: 'Architecture',
            paragraphs: [
              'Every Worker Node runs three essential pieces: kubelet (the systemd daemon talking to kube-apiserver), a CRI Container Runtime (containerd or CRI-O), and kube-proxy (usually deployed as a DaemonSet).',
              'Unlike control plane components, kubelet does not run inside a Pod — it runs directly as a host systemd service so it can bootstrap Static Pods and recover containers even after reboots.',
            ],
            command: 'systemctl status kubelet && crictl ps',
            metrics: [
              { label: 'kubelet Port', value: '10250 / HTTPS' },
              { label: 'Runtime', value: 'containerd (CRI)', tone: 'good' },
              { label: 'Network Proxy', value: 'kube-proxy / eBPF', tone: 'good' },
              { label: 'CLI Debug', value: 'crictl (not docker)' },
            ],
            nodes: [
              { id: 'api', label: 'kube-apiserver', sublabel: 'Control Plane', kind: 'apiserver', x: 140, y: 215, status: 'healthy' },
              { id: 'kubelet', label: 'kubelet', sublabel: 'systemd daemon', kind: 'node', x: 400, y: 135, status: 'active' },
              { id: 'cri', label: 'containerd', sublabel: 'CRI + runc', kind: 'pod', x: 650, y: 135, status: 'healthy' },
              { id: 'proxy', label: 'kube-proxy', sublabel: 'iptables / IPVS', kind: 'service', x: 400, y: 315, status: 'active' },
            ],
            edges: [
              { id: 'e1', from: 'api', to: 'kubelet', kind: 'sync', label: 'PodSpecs', animated: true },
              { id: 'e2', from: 'kubelet', to: 'cri', kind: 'reconcile', label: 'gRPC CRI', animated: true },
              { id: 'e3', from: 'api', to: 'proxy', kind: 'sync', label: 'Services + Endpoints', animated: true },
            ],
          },
          {
            id: 2,
            shortTitle: 'Pause Sandbox',
            title: 'Inside a Pod: the hidden pause container',
            category: 'Architecture',
            paragraphs: [
              'A Pod can hold multiple containers (for example, your app plus a FluentBit log shipper or an Istio Envoy sidecar). How do they share localhost and a single IP address?',
              'containerd first creates a tiny "pause" infrastructure container that owns the Linux network and IPC namespaces. Every container in the Pod joins that pause sandbox — so app and sidecar talk over 127.0.0.1!',
            ],
            keyIdea: 'Containers inside the same Pod share one IP address, port space (localhost), and mounted Volumes, while keeping isolated filesystems and CPU/RAM cgroups.',
            metrics: [
              { label: 'Pod IP', value: '10.244.1.18 (shared)', tone: 'good' },
              { label: 'Intra-Pod', value: 'localhost / 127.0.0.1', tone: 'good' },
              { label: 'Sandbox', value: 'registry.k8s.io/pause' },
              { label: 'Isolation', value: 'Per-container cgroup' },
            ],
            nodes: [
              { id: 'pause', label: 'Pause Sandbox', sublabel: 'NetNS 10.244.1.18', kind: 'node', x: 205, y: 215, status: 'active', annotation: 'Holds eth0 + IP' },
              { id: 'app', label: 'App Container', sublabel: 'Node.js :8080', kind: 'pod', x: 560, y: 125, status: 'healthy' },
              { id: 'sidecar', label: 'Sidecar Container', sublabel: 'Envoy Proxy :15001', kind: 'envoy', x: 560, y: 305, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'pause', to: 'app', kind: 'sync', label: 'Shares NetNS' },
              { id: 'e2', from: 'pause', to: 'sidecar', kind: 'sync', label: 'Shares NetNS' },
              { id: 'e3', from: 'sidecar', to: 'app', kind: 'request', label: '127.0.0.1:8080', animated: true },
            ],
          },
          {
            id: 3,
            shortTitle: 'Probes & Health',
            title: 'Liveness, Readiness, and Startup probes',
            category: 'Reconcile',
            paragraphs: [
              'kubelet actively checks container health using three probes: StartupProbe (waits for slow JVM/legacy boot), ReadinessProbe (decides if the Pod should receive Service traffic), and LivenessProbe (restarts the container if deadlocked).',
              'Never confuse Readiness with Liveness: if a database hiccups, failing Readiness safely removes the Pod from traffic, whereas failing Liveness triggers a destructive CrashLoopBackOff restart storm!',
            ],
            yaml: `livenessProbe:
  httpGet:
    path: /healthz
    port: 8080
  initialDelaySeconds: 15
  periodSeconds: 10
readinessProbe:
  httpGet:
    path: /ready
    port: 8080
  periodSeconds: 5`,
            metrics: [
              { label: 'Startup', value: 'Gates slow boot' },
              { label: 'Readiness', value: 'Controls Service traffic', tone: 'good' },
              { label: 'Liveness', value: 'Triggers container restart', tone: 'warn' },
              { label: 'Probe Types', value: 'HTTP / TCP / Exec / gRPC' },
            ],
            nodes: [
              { id: 'kubelet', label: 'kubelet Prober', sublabel: 'Every 5s / 10s', kind: 'node', x: 165, y: 215, status: 'active' },
              { id: 'pod', label: 'App Pod', sublabel: '/ready -> 503', kind: 'pod', x: 435, y: 215, status: 'warning', annotation: 'Not Ready' },
              { id: 'svc', label: 'Service Endpoints', sublabel: 'Pod Removed!', kind: 'service', x: 675, y: 215, status: 'healthy', annotation: 'Traffic spared' },
            ],
            edges: [
              { id: 'e1', from: 'kubelet', to: 'pod', kind: 'request', label: 'GET /ready', animated: true },
              { id: 'e2', from: 'pod', to: 'svc', kind: 'blocked', label: 'Removed from LB', dashed: true },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'workloads',
    number: '03',
    title: 'Workloads & Scaling',
    level: 'Intermediate',
    accentColor: '#D97706',
    summary: 'Master Pods, ReplicaSets, Rolling Deployments, StatefulSets, DaemonSets, Jobs/CronJobs, Scheduling rules, and HPA autoscaling.',
    lessons: [
      {
        id: 'pods-replicasets-deployments',
        moduleId: 'workloads',
        title: 'Pods, ReplicaSets & Rolling Deployments',
        subtitle: 'Zero-downtime rollouts, maxSurge/maxUnavailable math, and instant rollbacks.',
        durationMin: 11,
        level: 'Beginner',
        ckaDomain: 'Workloads & Scheduling',
        objectives: [
          'The ownership chain: Deployment -> ReplicaSet -> Pods',
          'How RollingUpdate replaces pods gradually using maxSurge and maxUnavailable',
          'Instant rollback with kubectl rollout undo',
          'Init containers and multi-container sidecar/adapter patterns',
        ],
        steps: [
          {
            id: 1,
            shortTitle: 'Hierarchy',
            title: 'Deployment owns ReplicaSet; ReplicaSet owns Pods',
            category: 'Architecture',
            paragraphs: [
              'In production you rarely create standalone Pods because they are never recreated if a node dies. Instead, you create a Deployment.',
              'The Deployment creates a versioned ReplicaSet (e.g. web-v1-6c8f9), and that ReplicaSet ensures exactly N matching Pods exist at all times.',
            ],
            command: 'kubectl create deployment api --image=nginx:1.26 --replicas=3',
            metrics: [
              { label: 'Deployment', value: 'api (rev 1)' },
              { label: 'ReplicaSet', value: 'api-6c8f9 (3/3)', tone: 'good' },
              { label: 'Strategy', value: 'RollingUpdate' },
              { label: 'History Limit', value: '10 revisions' },
            ],
            nodes: [
              { id: 'dep', label: 'Deployment: api', sublabel: 'Desired: 3 · v1', kind: 'controller', x: 150, y: 215, status: 'active' },
              { id: 'rs', label: 'ReplicaSet v1', sublabel: 'replicas: 3', kind: 'controller', x: 400, y: 215, status: 'healthy' },
              { id: 'p1', label: 'Pod v1-a', sublabel: 'Running', kind: 'pod', x: 650, y: 74, status: 'healthy' },
              { id: 'p2', label: 'Pod v1-b', sublabel: 'Running', kind: 'pod', x: 650, y: 205, status: 'healthy' },
              { id: 'p3', label: 'Pod v1-c', sublabel: 'Running', kind: 'pod', x: 650, y: 336, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'dep', to: 'rs', kind: 'reconcile', label: 'owns', animated: true },
              { id: 'e2', from: 'rs', to: 'p1', kind: 'sync' },
              { id: 'e3', from: 'rs', to: 'p2', kind: 'sync' },
              { id: 'e4', from: 'rs', to: 'p3', kind: 'sync' },
            ],
          },
          {
            id: 2,
            shortTitle: 'Rolling Update',
            title: 'Zero-downtime rollout with a second ReplicaSet',
            category: 'Reconcile',
            paragraphs: [
              'When you update the image to nginx:1.27, the Deployment does NOT delete the old ReplicaSet. It creates a brand-new ReplicaSet v2 and scales v2 up while scaling v1 down in lockstep.',
              'With maxSurge: 25% and maxUnavailable: 25%, at least 75% of capacity stays healthy and serving traffic throughout the entire release.',
            ],
            whatChanged: [
              '+ Created ReplicaSet v2 (scaled 0 -> 2)',
              '~ Scaled ReplicaSet v1 down (3 -> 1) only after v2 Pods passed readinessProbe',
            ],
            command: 'kubectl set image deployment/api nginx=nginx:1.27 && kubectl rollout status deploy/api',
            yaml: `strategy:
  type: RollingUpdate
  rollingUpdate:
    maxSurge: 1
    maxUnavailable: 0`,
            metrics: [
              { label: 'RS v1', value: '1 Pod draining', tone: 'warn' },
              { label: 'RS v2', value: '2 Pods Ready', tone: 'good' },
              { label: 'Downtime', value: '0 ms', tone: 'good' },
              { label: 'maxSurge', value: '+1 Pod' },
            ],
            nodes: [
              { id: 'dep', label: 'Deployment: api', sublabel: 'Rolling v1 -> v2', kind: 'controller', x: 145, y: 215, status: 'active' },
              { id: 'rs1', label: 'ReplicaSet v1', sublabel: 'Scaling down: 1', kind: 'controller', x: 400, y: 125, status: 'warning' },
              { id: 'rs2', label: 'ReplicaSet v2', sublabel: 'Scaling up: 2', kind: 'controller', x: 400, y: 305, status: 'healthy' },
              { id: 'p1', label: 'Pod v1-a', sublabel: 'Draining', kind: 'pod', x: 655, y: 125, status: 'warning' },
              { id: 'p2', label: 'Pods v2 (x2)', sublabel: 'Ready 2/2', kind: 'pod', x: 655, y: 305, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'dep', to: 'rs1', kind: 'sync', label: 'scale down', dashed: true },
              { id: 'e2', from: 'dep', to: 'rs2', kind: 'reconcile', label: 'scale up', animated: true },
              { id: 'e3', from: 'rs1', to: 'p1', kind: 'sync', dashed: true },
              { id: 'e4', from: 'rs2', to: 'p2', kind: 'reconcile', animated: true },
            ],
          },
          {
            id: 3,
            shortTitle: 'Instant Rollback',
            title: 'Bad release? Revert in one command',
            category: 'Command',
            paragraphs: [
              'Because Kubernetes retains the previous ReplicaSet v1 at replicas: 0 in its rollout history, rolling back a broken release takes seconds: just scale v1 back up and scale v2 to 0.',
              'You can inspect every revision with kubectl rollout history and jump to any specific revision number.',
            ],
            keyIdea: 'Old ReplicaSets are kept at 0 replicas specifically to make rollbacks atomic, fast, and deterministic.',
            command: 'kubectl rollout undo deployment/api --to-revision=1',
            metrics: [
              { label: 'Active Rev', value: 'Revision 1 (Restored)', tone: 'good' },
              { label: 'RS v1', value: '3 / 3 Running', tone: 'good' },
              { label: 'RS v2', value: '0 Replicas (Halted)' },
              { label: 'Recovery', value: '< 5 sec', tone: 'good' },
            ],
            nodes: [
              { id: 'cli', label: 'rollout undo', sublabel: '--to-revision=1', kind: 'client', x: 150, y: 215, status: 'active' },
              { id: 'rs1', label: 'ReplicaSet v1', sublabel: 'Restored: 3/3', kind: 'controller', x: 445, y: 145, status: 'healthy' },
              { id: 'rs2', label: 'ReplicaSet v2', sublabel: 'Scaled to 0', kind: 'controller', x: 445, y: 305, status: 'dim' },
              { id: 'pods', label: '3 Stable Pods', sublabel: 'nginx:1.26', kind: 'pod', x: 675, y: 145, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'cli', to: 'rs1', kind: 'reconcile', label: 'Restore v1', animated: true },
              { id: 'e2', from: 'rs1', to: 'pods', kind: 'reconcile', animated: true },
            ],
          },
        ],
      },
      {
        id: 'statefulsets-daemonsets-jobs',
        moduleId: 'workloads',
        title: 'StatefulSets, DaemonSets, Jobs & CronJobs',
        subtitle: 'Choosing the right workload controller for databases, node agents, and batch tasks.',
        durationMin: 10,
        level: 'Intermediate',
        ckaDomain: 'Workloads & Scheduling',
        objectives: [
          'Why databases need StatefulSets: stable DNS ordinals (db-0, db-1) and sticky PVCs',
          'How DaemonSets ensure exactly one Pod per node for logging, monitoring, and CNI',
          'Running finite batch tasks with Jobs (completions, parallelism) and CronJobs',
        ],
        steps: [
          {
            id: 1,
            shortTitle: 'StatefulSet',
            title: 'Sticky network identity + dedicated disk per Pod',
            category: 'Storage',
            paragraphs: [
              'Stateless Deployment Pods are interchangeable cattle: random suffixes and shared volumes. Distributed databases like PostgreSQL, Kafka, or Redis Cluster need stable identities and dedicated storage.',
              'A StatefulSet combined with a Headless Service (clusterIP: None) gives each Pod a deterministic hostname (postgres-0, postgres-1) and its own PersistentVolumeClaim via volumeClaimTemplates.',
            ],
            keyIdea: 'If postgres-1 crashes and moves to another worker node, it keeps both the DNS name postgres-1.postgres and re-attaches its exact disk data-postgres-1.',
            yaml: `apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: postgres
spec:
  serviceName: "postgres-headless"
  replicas: 3
  volumeClaimTemplates:
  - metadata:
      name: data
    spec:
      accessModes: ["ReadWriteOnce"]
      resources:
        requests: { storage: 20Gi }`,
            metrics: [
              { label: 'Pod Names', value: 'postgres-0, 1, 2', tone: 'good' },
              { label: 'Service', value: 'Headless (None)' },
              { label: 'Rollout Order', value: '0 -> 1 -> 2 (Ordered)' },
              { label: 'Storage', value: '1 Sticky PVC / Pod', tone: 'good' },
            ],
            nodes: [
              { id: 'svc', label: 'Headless Service', sublabel: 'clusterIP: None', kind: 'service', x: 145, y: 215, status: 'active' },
              { id: 'p0', label: 'postgres-0', sublabel: 'Primary', kind: 'pod', x: 420, y: 74, status: 'healthy' },
              { id: 'p1', label: 'postgres-1', sublabel: 'Replica', kind: 'pod', x: 420, y: 205, status: 'healthy' },
              { id: 'p2', label: 'postgres-2', sublabel: 'Replica', kind: 'pod', x: 420, y: 336, status: 'healthy' },
              { id: 'v0', label: 'data-postgres-0', sublabel: '20Gi SSD', kind: 'volume', x: 660, y: 74, status: 'healthy' },
              { id: 'v1', label: 'data-postgres-1', sublabel: '20Gi SSD', kind: 'volume', x: 660, y: 205, status: 'healthy' },
              { id: 'v2', label: 'data-postgres-2', sublabel: '20Gi SSD', kind: 'volume', x: 660, y: 336, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'svc', to: 'p0', kind: 'request', label: 'DNS SRV', animated: true },
              { id: 'e2', from: 'svc', to: 'p1', kind: 'request', animated: true },
              { id: 'e3', from: 'p0', to: 'v0', kind: 'sync' },
              { id: 'e4', from: 'p1', to: 'v1', kind: 'sync' },
              { id: 'e5', from: 'p2', to: 'v2', kind: 'sync' },
            ],
          },
          {
            id: 2,
            shortTitle: 'DaemonSet',
            title: 'Exactly one agent Pod on every node automatically',
            category: 'Architecture',
            paragraphs: [
              'Log collectors (FluentBit), node metrics exporters (Prometheus Node Exporter), and CNI network plugins (Calico, Cilium) must run once on every machine.',
              'A DaemonSet automatically schedules one Pod on every matching node — and when a new worker node joins the cluster, the DaemonSet immediately places a Pod on it without changing any replica count.',
            ],
            command: 'kubectl get daemonsets -A',
            metrics: [
              { label: 'Placement', value: '1 Pod / Node', tone: 'good' },
              { label: 'New Node', value: 'Auto-scheduled', tone: 'good' },
              { label: 'Common Uses', value: 'CNI, Logs, Metrics' },
              { label: 'Drain Flag', value: '--ignore-daemonsets' },
            ],
            nodes: [
              { id: 'ds', label: 'DaemonSet', sublabel: 'fluentbit-agent', kind: 'controller', x: 165, y: 215, status: 'active' },
              { id: 'n1', label: 'Worker 1', sublabel: 'fluentbit-x1', kind: 'node', x: 520, y: 74, status: 'healthy' },
              { id: 'n2', label: 'Worker 2', sublabel: 'fluentbit-x2', kind: 'node', x: 520, y: 205, status: 'healthy' },
              { id: 'n3', label: 'Worker 3 (New)', sublabel: '+ fluentbit-x3', kind: 'node', x: 520, y: 336, status: 'active', annotation: 'Auto-injected' },
            ],
            edges: [
              { id: 'e1', from: 'ds', to: 'n1', kind: 'reconcile', animated: true },
              { id: 'e2', from: 'ds', to: 'n2', kind: 'reconcile', animated: true },
              { id: 'e3', from: 'ds', to: 'n3', kind: 'reconcile', label: 'Auto-place', animated: true },
            ],
          },
          {
            id: 3,
            shortTitle: 'Jobs & CronJobs',
            title: 'Run-to-completion tasks and scheduled cron batches',
            category: 'Reconcile',
            paragraphs: [
              'Unlike Deployments that restart containers forever, a Job runs Pods until a target number of successful exit-code-0 completions is reached — ideal for DB migrations, video transcoding, or nightly reports.',
              'A CronJob wraps a Job on a standard cron schedule (e.g. "0 2 * * *" for 2 AM daily) with concurrencyPolicy (Allow, Forbid, Replace) and automatic history cleanup.',
            ],
            command: 'kubectl create cronjob nightly-backup --image=busybox --schedule="0 2 * * *" -- /bin/sh -c "backup.sh"',
            metrics: [
              { label: 'Schedule', value: '0 2 * * * (Daily)' },
              { label: 'Completions', value: '3 / 3 Succeeded', tone: 'good' },
              { label: 'Parallelism', value: '2 workers' },
              { label: 'RestartPolicy', value: 'OnFailure / Never' },
            ],
            nodes: [
              { id: 'cj', label: 'CronJob', sublabel: '0 2 * * *', kind: 'controller', x: 155, y: 215, status: 'active' },
              { id: 'job', label: 'Job Run #42', sublabel: 'completions: 3', kind: 'controller', x: 410, y: 215, status: 'active' },
              { id: 'p1', label: 'Batch Pod 1', sublabel: 'Completed (0)', kind: 'pod', x: 655, y: 150, status: 'healthy' },
              { id: 'p2', label: 'Batch Pod 2', sublabel: 'Completed (0)', kind: 'pod', x: 655, y: 280, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'cj', to: 'job', kind: 'reconcile', label: 'Spawns at 02:00', animated: true },
              { id: 'e2', from: 'job', to: 'p1', kind: 'reconcile', animated: true },
              { id: 'e3', from: 'job', to: 'p2', kind: 'reconcile', animated: true },
            ],
          },
        ],
      },
      {
        id: 'scheduling-and-autoscaling',
        moduleId: 'workloads',
        title: 'Advanced Scheduling, Taints & Autoscaling (HPA)',
        subtitle: 'Control exactly where Pods land and scale replicas automatically with traffic.',
        durationMin: 11,
        level: 'Intermediate',
        ckaDomain: 'Workloads & Scheduling',
        objectives: [
          'Requests vs Limits and QoS classes (Guaranteed, Burstable, BestEffort)',
          'Taints & Tolerations vs Node Affinity & Pod Anti-Affinity',
          'How HorizontalPodAutoscaler (HPA) uses Metrics Server to calculate desired replicas',
          'PodDisruptionBudgets (PDB) for safe cluster upgrades',
        ],
        steps: [
          {
            id: 1,
            shortTitle: 'Requests & Limits',
            title: 'CPU is compressible; Memory causes OOMKilled',
            category: 'Architecture',
            paragraphs: [
              'requests tell kube-scheduler the minimum CPU and RAM reserved for a Pod on a node. limits enforce the hard ceiling via Linux cgroups.',
              'If a container exceeds its CPU limit, the kernel throttles it cleanly. If it exceeds its Memory limit, the Linux OOM Killer terminates it immediately with Exit Code 137 (OOMKilled).',
            ],
            keyIdea: 'Set requests == limits on critical workloads to earn the Guaranteed QoS class so they are evicted last under node pressure.',
            yaml: `resources:
  requests:
    cpu: "250m"
    memory: "256Mi"
  limits:
    cpu: "500m"
    memory: "512Mi"`,
            metrics: [
              { label: 'CPU Over-Limit', value: 'Throttled (CFS)', tone: 'warn' },
              { label: 'Mem Over-Limit', value: 'OOMKilled (137)', tone: 'bad' },
              { label: 'QoS Top Tier', value: 'Guaranteed', tone: 'good' },
              { label: 'Unit 1000m', value: '1 vCPU core' },
            ],
            nodes: [
              { id: 'sched', label: 'kube-scheduler', sublabel: 'Checks requests', kind: 'scheduler', x: 170, y: 215, status: 'active' },
              { id: 'n1', label: 'Worker 1 (GPU)', sublabel: '3.5/4 CPU used', kind: 'node', x: 525, y: 140, status: 'warning', annotation: 'Insufficient free req' },
              { id: 'n2', label: 'Worker 2', sublabel: '1.0/4 CPU used', kind: 'node', x: 525, y: 295, status: 'healthy', annotation: 'Pod placed here' },
            ],
            edges: [
              { id: 'e1', from: 'sched', to: 'n1', kind: 'blocked', label: 'Filtered out', dashed: true },
              { id: 'e2', from: 'sched', to: 'n2', kind: 'reconcile', label: 'Fits 250m/256Mi', animated: true },
            ],
          },
          {
            id: 2,
            shortTitle: 'Taints & Affinity',
            title: 'Repel Pods with Taints; attract them with Affinity',
            category: 'Reconcile',
            paragraphs: [
              'A Taint on a node (like gpu=nvidia:NoSchedule) repels all Pods unless they explicitly declare a matching Toleration. This is why normal Pods never land on your Control Plane node!',
              'Use nodeAffinity to attract Pods to specific zones or instance types, and podAntiAffinity to spread replicas across separate availability zones for high availability.',
            ],
            command: 'kubectl taint nodes worker-gpu gpu=nvidia:NoSchedule',
            metrics: [
              { label: 'Taint Effects', value: 'NoSchedule / NoExecute' },
              { label: 'Control Plane', value: 'Tainted by default', tone: 'good' },
              { label: 'Anti-Affinity', value: '1 replica per AZ', tone: 'good' },
              { label: 'TopologySpread', value: 'Even zone balance' },
            ],
            nodes: [
              { id: 'pod1', label: 'Web Pod', sublabel: 'No GPU toleration', kind: 'pod', x: 165, y: 135, status: 'healthy' },
              { id: 'pod2', label: 'ML Training Pod', sublabel: 'tolerates gpu=nvidia', kind: 'pod', x: 165, y: 300, status: 'active' },
              { id: 'gpu', label: 'GPU Node', sublabel: 'Taint: gpu=nvidia', kind: 'node', x: 585, y: 215, status: 'healthy', annotation: 'NoSchedule' },
            ],
            edges: [
              { id: 'e1', from: 'pod1', to: 'gpu', kind: 'blocked', label: 'Repelled', dashed: true },
              { id: 'e2', from: 'pod2', to: 'gpu', kind: 'reconcile', label: 'Toleration Matches', animated: true },
            ],
          },
          {
            id: 3,
            shortTitle: 'HPA Formula',
            title: 'HorizontalPodAutoscaler scales on live metrics',
            category: 'Traffic',
            paragraphs: [
              'Every 15 seconds, the HPA controller queries metrics-server (or custom Prometheus metrics) and calculates: desiredReplicas = ceil(currentReplicas * (currentMetric / targetMetric)).',
              'If 2 Pods hit 140% of their 70% CPU target, HPA automatically scales to 4 Pods — and waits for a stabilization window (default 5 min) before scaling back down to avoid flapping.',
            ],
            command: 'kubectl autoscale deployment api --cpu-percent=70 --min=2 --max=10',
            yaml: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70`,
            metrics: [
              { label: 'Current CPU', value: '140% avg', tone: 'warn' },
              { label: 'Target CPU', value: '70%' },
              { label: 'Formula', value: 'ceil(2 * 140/70) = 4', tone: 'good' },
              { label: 'Scale Window', value: '15s poll / 5m down' },
            ],
            nodes: [
              { id: 'ms', label: 'metrics-server', sublabel: 'CPU: 140%', kind: 'config', x: 155, y: 215, status: 'warning' },
              { id: 'hpa', label: 'HPA Controller', sublabel: 'Target: 70% CPU', kind: 'controller', x: 410, y: 215, status: 'active', annotation: '2 -> 4 Replicas' },
              { id: 'dep', label: 'Deployment: api', sublabel: '4 / 4 Ready', kind: 'pod', x: 660, y: 215, status: 'healthy' },
            ],
            edges: [
              { id: 'e1', from: 'ms', to: 'hpa', kind: 'sync', label: 'Pod CPU metrics', animated: true },
              { id: 'e2', from: 'hpa', to: 'dep', kind: 'reconcile', label: 'Patch replicas=4', animated: true },
            ],
          },
        ],
      },
    ],
  },
];
