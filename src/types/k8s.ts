export type AppTab = 'learn' | 'practice' | 'lab' | 'cheatsheets' | 'roadmap';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type StepCategory =
  | 'Problem'
  | 'Architecture'
  | 'Reconcile'
  | 'Command'
  | 'Traffic'
  | 'Security'
  | 'Storage'
  | 'Failure'
  | 'Recap';

export type NodeKind =
  | 'client'
  | 'apiserver'
  | 'etcd'
  | 'scheduler'
  | 'controller'
  | 'node'
  | 'pod'
  | 'service'
  | 'ingress'
  | 'envoy'
  | 'volume'
  | 'config'
  | 'rbac'
  | 'coredns'
  | 'helm';

export type NodeStatus = 'idle' | 'active' | 'healthy' | 'warning' | 'error' | 'dim';

export interface DiagramNode {
  id: string;
  label: string;
  sublabel?: string;
  kind: NodeKind;
  x: number; // 0..800 coordinate space
  y: number; // 0..420 coordinate space
  status?: NodeStatus;
  annotation?: string;
  group?: string;
}

export type EdgeKind = 'request' | 'reconcile' | 'sync' | 'blocked' | 'mtls';

export interface DiagramEdge {
  id: string;
  from: string;
  to: string;
  kind: EdgeKind;
  label?: string;
  animated?: boolean;
  dashed?: boolean;
}

export interface StepMetric {
  label: string;
  value: string;
  tone?: 'neutral' | 'good' | 'warn' | 'bad';
}

export interface LessonStep {
  id: number;
  shortTitle: string;
  title: string;
  category: StepCategory;
  paragraphs: string[];
  keyIdea?: string;
  whatChanged?: string[];
  command?: string;
  yaml?: string;
  metrics: StepMetric[];
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  stageNote?: string;
}

export interface Lesson {
  id: string;
  moduleId: string;
  title: string;
  subtitle: string;
  durationMin: number;
  level: DifficultyLevel;
  ckaDomain: string;
  objectives: string[];
  steps: LessonStep[];
}

export interface CourseModule {
  id: string;
  number: string;
  title: string;
  level: DifficultyLevel;
  accentColor: string;
  summary: string;
  lessons: Lesson[];
}

export interface SimPod {
  name: string;
  namespace: string;
  node: string;
  status: 'Running' | 'Pending' | 'CrashLoopBackOff' | 'Terminating';
  image: string;
  restarts: number;
  cpuPct: number;
  labels: Record<string, string>;
  version?: 'v1' | 'v2';
  hasSidecar?: boolean;
}

export interface SimDeployment {
  name: string;
  namespace: string;
  replicas: number;
  image: string;
  selector: Record<string, string>;
}

export interface SimService {
  name: string;
  namespace: string;
  type: 'ClusterIP' | 'NodePort' | 'LoadBalancer';
  clusterIP: string;
  port: number;
  targetPort: number;
  selector: Record<string, string>;
}

export interface SimNode {
  name: string;
  role: 'control-plane' | 'worker';
  status: 'Ready' | 'NotReady' | 'Ready,SchedulingDisabled';
  cpuCapacity: number;
  memCapacityGi: number;
}

export interface SimClusterState {
  nodes: SimNode[];
  deployments: SimDeployment[];
  pods: SimPod[];
  services: SimService[];
  configMaps: { name: string; namespace: string; keys: string[] }[];
  pvcs: { name: string; namespace: string; status: 'Bound' | 'Pending'; capacity: string; storageClass: string }[];
  networkPolicies: { name: string; namespace: string; defaultDeny: boolean }[];
  roles: { name: string; namespace: string; verbs: string[]; resources: string[] }[];
  roleBindings: { name: string; namespace: string; role: string; subject: string }[];
  virtualServices: { name: string; host: string; v1Weight: number; v2Weight: number; mtlsStrict: boolean }[];
  etcdSnapshots: string[];
  helmReleases: { name: string; chart: string; revision: number; status: string }[];
  events: string[];
  commandHistory: string[];
}

export interface PracticeChallenge {
  id: string;
  number: string;
  title: string;
  domain: string;
  level: DifficultyLevel;
  prompt: string;
  hint: string;
  solutionCommand: string;
  starterYaml?: string;
  initialState: () => SimClusterState;
  verify: (state: SimClusterState) => { passed: boolean; message: string };
}

export interface CheatsheetCommand {
  id: string;
  category:
    | 'Core & Pods'
    | 'Deployments & Scaling'
    | 'Services & Networking'
    | 'Istio & Gateway'
    | 'Storage & Config'
    | 'RBAC & Security'
    | 'Troubleshooting & CKA';
  command: string;
  description: string;
  exampleOutput?: string;
}

export interface YamlTemplate {
  id: string;
  title: string;
  category: string;
  summary: string;
  yaml: string;
}

export interface ClusterLabConfig {
  desiredReplicas: number;
  trafficRps: number;
  hpaEnabled: boolean;
  node2Healthy: boolean;
  node3Healthy: boolean;
  routingMode: 'clusterip' | 'ingress' | 'istio-canary';
  canaryPercent: number;
  mtlsStrict: boolean;
  networkPolicyDeny: boolean;
  podCrashedIndex: number | null;
}

export interface ClusterLabSnapshot {
  effectiveReplicas: number;
  hpaRecommended: number;
  avgCpuPct: number;
  healthyWorkerCount: number;
  pods: {
    id: string;
    name: string;
    node: string;
    version: 'v1' | 'v2';
    status: 'Running' | 'CrashLoopBackOff' | 'Pending';
    cpuPct: number;
    trafficSharePct: number;
  }[];
  v1TrafficPct: number;
  v2TrafficPct: number;
  blockedConnections: boolean;
  events: string[];
  generatedYaml: string;
}
