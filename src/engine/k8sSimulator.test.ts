import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyYamlManifest,
  computeClusterLabSnapshot,
  createBaseClusterState,
  executeKubectlCommand,
  searchLessons,
} from './k8sSimulator';
import { COURSE_MODULES } from '../data/curriculum';
import { PRACTICE_CHALLENGES } from '../data/labsAndCheatsheets';

test('kubectl create deployment and scale reconciles pod count accurately', () => {
  const initial = createBaseClusterState();
  const created = executeKubectlCommand(
    initial,
    'kubectl create deployment payments --image=nginx:1.27 --replicas=3'
  );
  assert.equal(created.isError, false);
  assert.match(created.output, /deployment\.apps\/payments created/);

  const paymentPods = created.nextState.pods.filter((p) => p.labels.app === 'payments');
  assert.equal(paymentPods.length, 3);
  assert.ok(paymentPods.every((p) => p.status === 'Running'));

  const scaledDown = executeKubectlCommand(
    created.nextState,
    'kubectl scale deployment payments --replicas=1'
  );
  assert.equal(scaledDown.isError, false);
  assert.equal(
    scaledDown.nextState.pods.filter((p) => p.labels.app === 'payments').length,
    1
  );
});

test('kubectl drain evicts pods from target worker onto surviving ready worker', () => {
  const initial = createBaseClusterState();
  const drained = executeKubectlCommand(
    initial,
    'kubectl drain worker-02 --ignore-daemonsets'
  );
  assert.equal(drained.isError, false);
  const w2 = drained.nextState.nodes.find((n) => n.name === 'worker-02');
  assert.equal(w2?.status, 'Ready,SchedulingDisabled');
  assert.equal(
    drained.nextState.pods.filter((p) => p.node === 'worker-02').length,
    0
  );
});

test('RBAC role, rolebinding, and auth can-i evaluate least-privilege rules', () => {
  const base = createBaseClusterState();
  const before = executeKubectlCommand(base, 'kubectl auth can-i get pods --as=dev-alice');
  assert.equal(before.output, 'no');

  const r1 = executeKubectlCommand(
    base,
    'kubectl create role pod-reader --verb=get,list --resource=pods'
  );
  const r2 = executeKubectlCommand(
    r1.nextState,
    'kubectl create rolebinding alice-read --role=pod-reader --user=dev-alice'
  );
  const afterGet = executeKubectlCommand(
    r2.nextState,
    'kubectl auth can-i get pods --as=dev-alice'
  );
  const afterDelete = executeKubectlCommand(
    r2.nextState,
    'kubectl auth can-i delete pods --as=dev-alice'
  );
  assert.equal(afterGet.output, 'yes');
  assert.equal(afterDelete.output, 'no');
});

test('applyYamlManifest parses Istio VirtualService and NetworkPolicy manifests', () => {
  const base = createBaseClusterState();
  const vsRes = applyYamlManifest(
    base,
    `apiVersion: networking.istio.io/v1beta1
kind: VirtualService
metadata:
  name: shop-canary
spec:
  hosts:
  - web-frontend
  http:
  - route:
    - destination: { host: web-frontend, subset: v1 }
      weight: 90
    - destination: { host: web-frontend, subset: v2 }
      weight: 10`
  );
  assert.equal(vsRes.isError, false);
  assert.equal(vsRes.nextState.virtualServices.length, 1);
  assert.equal(vsRes.nextState.virtualServices[0].v1Weight, 90);
  assert.equal(vsRes.nextState.virtualServices[0].v2Weight, 10);

  const lab = PRACTICE_CHALLENGES.find((c) => c.id === 'cka-istio-canary')!;
  assert.equal(lab.verify(vsRes.nextState).passed, true);
});

test('Cluster Lab snapshot computes HPA scaling, failover placement, and Istio canary splits', () => {
  const snap = computeClusterLabSnapshot({
    desiredReplicas: 2,
    trafficRps: 300,
    hpaEnabled: true,
    node2Healthy: false,
    node3Healthy: true,
    routingMode: 'istio-canary',
    canaryPercent: 20,
    mtlsStrict: true,
    networkPolicyDeny: false,
    podCrashedIndex: null,
  });

  // 300 RPS / 60 = 5 pods via HPA
  assert.equal(snap.effectiveReplicas, 5);
  assert.equal(snap.healthyWorkerCount, 2);
  assert.equal(snap.pods.filter((p) => p.node === 'worker-2').length, 0);
  assert.equal(snap.v1TrafficPct, 80);
  assert.equal(snap.v2TrafficPct, 20);
  assert.match(snap.generatedYaml, /kind: VirtualService/);
  assert.match(snap.generatedYaml, /mode: STRICT/);
});

test('curriculum search locates Istio and etcd lessons accurately', () => {
  const istioMatches = searchLessons(COURSE_MODULES, 'istio');
  assert.ok(istioMatches.some((l) => l.id === 'istio-service-mesh'));

  const etcdMatches = searchLessons(COURSE_MODULES, 'etcd');
  assert.ok(etcdMatches.length >= 2);
});
