import type {
  ClusterLabConfig,
  ClusterLabSnapshot,
  CourseModule,
  Lesson,
  SimClusterState,
  SimPod,
} from '../types/k8s';

export function createBaseClusterState(): SimClusterState {
  return {
    nodes: [
      { name: 'k8s-cp-01', role: 'control-plane', status: 'Ready', cpuCapacity: 4, memCapacityGi: 8 },
      { name: 'worker-01', role: 'worker', status: 'Ready', cpuCapacity: 4, memCapacityGi: 16 },
      { name: 'worker-02', role: 'worker', status: 'Ready', cpuCapacity: 4, memCapacityGi: 16 },
    ],
    deployments: [
      {
        name: 'web-frontend',
        namespace: 'default',
        replicas: 2,
        image: 'nginx:1.27',
        selector: { app: 'web-frontend' },
      },
    ],
    pods: [
      {
        name: 'web-frontend-7d9f8c-a1b2c',
        namespace: 'default',
        node: 'worker-01',
        status: 'Running',
        image: 'nginx:1.27',
        restarts: 0,
        cpuPct: 24,
        labels: { app: 'web-frontend' },
        version: 'v1',
      },
      {
        name: 'web-frontend-7d9f8c-d3e4f',
        namespace: 'default',
        node: 'worker-02',
        status: 'Running',
        image: 'nginx:1.27',
        restarts: 0,
        cpuPct: 21,
        labels: { app: 'web-frontend' },
        version: 'v1',
      },
    ],
    services: [
      {
        name: 'kubernetes',
        namespace: 'default',
        type: 'ClusterIP',
        clusterIP: '10.96.0.1',
        port: 443,
        targetPort: 6443,
        selector: {},
      },
    ],
    configMaps: [
      { name: 'app-config', namespace: 'default', keys: ['LOG_LEVEL', 'API_TIMEOUT'] },
    ],
    pvcs: [],
    networkPolicies: [],
    roles: [],
    roleBindings: [],
    virtualServices: [],
    etcdSnapshots: [],
    helmReleases: [
      { name: 'ingress-nginx', chart: 'ingress-nginx-4.11.0', revision: 1, status: 'deployed' },
    ],
    events: [
      'Normal  Scheduled  pod/web-frontend-7d9f8c-a1b2c  Successfully assigned default/web-frontend-7d9f8c-a1b2c to worker-01',
      'Normal  Started    pod/web-frontend-7d9f8c-d3e4f  Started container nginx',
    ],
    commandHistory: [],
  };
}

function cloneState(state: SimClusterState): SimClusterState {
  return JSON.parse(JSON.stringify(state)) as SimClusterState;
}

function getReadyWorkers(state: SimClusterState): string[] {
  return state.nodes
    .filter((n) => n.role === 'worker' && n.status === 'Ready')
    .map((n) => n.name);
}

function pad(str: string, len: number): string {
  return str.length >= len ? `${str} ` : str + ' '.repeat(len - str.length);
}

function reconcileDeploymentPods(state: SimClusterState, deployName: string): void {
  const dep = state.deployments.find((d) => d.name === deployName);
  if (!dep) return;
  const matching = state.pods.filter((p) => p.labels.app === deployName);
  const readyWorkers = getReadyWorkers(state);

  if (matching.length < dep.replicas) {
    const toAdd = dep.replicas - matching.length;
    for (let i = 0; i < toAdd; i++) {
      const idx = matching.length + i + 1;
      const targetNode =
        readyWorkers.length > 0 ? readyWorkers[(idx - 1) % readyWorkers.length] : '<none>';
      const suffix = `${idx}k${(deployName.length * 7 + idx * 13) % 89 + 10}`;
      const newPod: SimPod = {
        name: `${deployName}-6c8f9-${suffix}`,
        namespace: dep.namespace,
        node: targetNode,
        status: readyWorkers.length > 0 ? 'Running' : 'Pending',
        image: dep.image,
        restarts: 0,
        cpuPct: 18 + ((idx * 7) % 20),
        labels: { ...dep.selector },
        version: 'v1',
      };
      state.pods.push(newPod);
      state.events.unshift(
        readyWorkers.length > 0
          ? `Normal  Scheduled  pod/${newPod.name}  Assigned to ${targetNode}`
          : `Warning FailedScheduling  pod/${newPod.name}  0/${state.nodes.length} nodes available`
      );
    }
  } else if (matching.length > dep.replicas) {
    let toRemove = matching.length - dep.replicas;
    state.pods = state.pods.filter((p) => {
      if (p.labels.app === deployName && toRemove > 0) {
        toRemove--;
        state.events.unshift(`Normal  Killing  pod/${p.name}  Stopping container`);
        return false;
      }
      return true;
    });
  }
}

export interface CommandResult {
  nextState: SimClusterState;
  output: string;
  isError: boolean;
}

export function applyYamlManifest(state: SimClusterState, yamlText: string): CommandResult {
  const next = cloneState(state);
  const raw = yamlText.trim();
  if (!raw) {
    return { nextState: next, output: 'error: empty YAML manifest provided', isError: true };
  }

  const kindMatch = raw.match(/kind:\s*([A-Za-z]+)/);
  const nameMatch = raw.match(/metadata:[\s\S]*?name:\s*([a-zA-Z0-9-_.]+)/);
  const nsMatch = raw.match(/namespace:\s*([a-zA-Z0-9-_]+)/);

  if (!kindMatch || !nameMatch) {
    return {
      nextState: next,
      output: 'error: unable to parse YAML — ensure both "kind:" and "metadata.name:" are specified',
      isError: true,
    };
  }

  const kind = kindMatch[1];
  const name = nameMatch[1];
  const namespace = nsMatch ? nsMatch[1] : 'default';

  if (kind === 'Deployment') {
    const replicasMatch = raw.match(/replicas:\s*(\d+)/);
    const imageMatch = raw.match(/image:\s*([^\s\n]+)/);
    const replicas = replicasMatch ? Math.max(0, Math.min(12, parseInt(replicasMatch[1], 10))) : 2;
    const image = imageMatch ? imageMatch[1] : 'nginx:1.27';
    const existing = next.deployments.find((d) => d.name === name);
    if (existing) {
      existing.replicas = replicas;
      existing.image = image;
      next.pods.forEach((p) => {
        if (p.labels.app === name) {
          p.image = image;
          p.status = 'Running';
        }
      });
    } else {
      next.deployments.push({ name, namespace, replicas, image, selector: { app: name } });
    }
    reconcileDeploymentPods(next, name);
    next.events.unshift(`Normal  ScalingReplicaSet  deployment/${name}  Scaled to ${replicas} replicas`);
    next.commandHistory.push(`kubectl apply -f ${name}.yaml`);
    return { nextState: next, output: `deployment.apps/${name} configured`, isError: false };
  }

  if (kind === 'NetworkPolicy') {
    const isDefaultDeny =
      raw.includes('podSelector: {}') || raw.includes('podSelector:{}') || !raw.includes('from:');
    const existing = next.networkPolicies.find((np) => np.name === name);
    if (!existing) {
      next.networkPolicies.push({ name, namespace, defaultDeny: isDefaultDeny });
    } else {
      existing.defaultDeny = isDefaultDeny;
    }
    next.events.unshift(`Normal  NetworkPolicyApplied  networkpolicy/${name}  Enforced in ${namespace}`);
    next.commandHistory.push(`kubectl apply -f ${name}.yaml`);
    return { nextState: next, output: `networkpolicy.networking.k8s.io/${name} created`, isError: false };
  }

  if (kind === 'PersistentVolumeClaim') {
    const sizeMatch = raw.match(/storage:\s*([0-9]+[A-Za-z]+)/);
    const scMatch = raw.match(/storageClassName:\s*([a-zA-Z0-9-_]+)/);
    const capacity = sizeMatch ? sizeMatch[1] : '10Gi';
    const storageClass = scMatch ? scMatch[1] : 'standard-csi';
    if (!next.pvcs.some((p) => p.name === name)) {
      next.pvcs.push({ name, namespace, status: 'Bound', capacity, storageClass });
    }
    next.events.unshift(`Normal  ProvisioningSucceeded  pvc/${name}  Bound ${capacity} via ${storageClass}`);
    next.commandHistory.push(`kubectl apply -f ${name}.yaml`);
    return { nextState: next, output: `persistentvolumeclaim/${name} created`, isError: false };
  }

  if (kind === 'VirtualService') {
    const hostMatch = raw.match(/hosts:[\s\S]*?-\s*([a-zA-Z0-9-_.]+)/);
    const weights = [...raw.matchAll(/weight:\s*(\d+)/g)].map((m) => parseInt(m[1], 10));
    const v1Weight = weights[0] ?? 90;
    const v2Weight = weights[1] ?? Math.max(0, 100 - v1Weight);
    const host = hostMatch ? hostMatch[1] : name;
    const existing = next.virtualServices.find((vs) => vs.name === name);
    if (existing) {
      existing.v1Weight = v1Weight;
      existing.v2Weight = v2Weight;
      existing.host = host;
    } else {
      next.virtualServices.push({ name, host, v1Weight, v2Weight, mtlsStrict: true });
    }
    next.events.unshift(
      `Normal  IstioSync  virtualservice/${name}  Pushed xDS route (${v1Weight}% v1 / ${v2Weight}% v2) to Envoy sidecars`
    );
    next.commandHistory.push(`kubectl apply -f ${name}.yaml`);
    return { nextState: next, output: `virtualservice.networking.istio.io/${name} configured`, isError: false };
  }

  if (kind === 'Service') {
    const portMatch = raw.match(/port:\s*(\d+)/);
    const targetMatch = raw.match(/targetPort:\s*(\d+)/);
    const typeMatch = raw.match(/type:\s*(ClusterIP|NodePort|LoadBalancer)/);
    const appMatch = raw.match(/app:\s*([a-zA-Z0-9-_]+)/);
    const port = portMatch ? parseInt(portMatch[1], 10) : 80;
    const targetPort = targetMatch ? parseInt(targetMatch[1], 10) : port;
    const type = (typeMatch ? typeMatch[1] : 'ClusterIP') as 'ClusterIP' | 'NodePort' | 'LoadBalancer';
    if (!next.services.some((s) => s.name === name)) {
      next.services.push({
        name,
        namespace,
        type,
        clusterIP: `10.96.${10 + next.services.length}.42`,
        port,
        targetPort,
        selector: appMatch ? { app: appMatch[1] } : {},
      });
    }
    next.commandHistory.push(`kubectl apply -f ${name}.yaml`);
    return { nextState: next, output: `service/${name} created`, isError: false };
  }

  if (kind === 'Role') {
    const verbsMatch = raw.match(/verbs:\s*\[([^\]]+)\]/);
    const resMatch = raw.match(/resources:\s*\[([^\]]+)\]/);
    const verbs = verbsMatch
      ? verbsMatch[1].replace(/["'\s]/g, '').split(',').filter(Boolean)
      : ['get', 'list'];
    const resources = resMatch
      ? resMatch[1].replace(/["'\s]/g, '').split(',').filter(Boolean)
      : ['pods'];
    if (!next.roles.some((r) => r.name === name)) {
      next.roles.push({ name, namespace, verbs, resources });
    }
    next.commandHistory.push(`kubectl apply -f ${name}.yaml`);
    return { nextState: next, output: `role.rbac.authorization.k8s.io/${name} created`, isError: false };
  }

  if (kind === 'RoleBinding') {
    const roleRefMatch = raw.match(/roleRef:[\s\S]*?name:\s*([a-zA-Z0-9-_]+)/);
    const subjMatch = raw.match(/subjects:[\s\S]*?name:\s*([a-zA-Z0-9-_]+)/);
    next.roleBindings.push({
      name,
      namespace,
      role: roleRefMatch ? roleRefMatch[1] : 'pod-reader',
      subject: subjMatch ? subjMatch[1] : 'dev-user',
    });
    next.commandHistory.push(`kubectl apply -f ${name}.yaml`);
    return { nextState: next, output: `rolebinding.rbac.authorization.k8s.io/${name} created`, isError: false };
  }

  return {
    nextState: next,
    output: `${kind.toLowerCase()}/${name} configured`,
    isError: false,
  };
}

export function executeKubectlCommand(state: SimClusterState, rawCommand: string): CommandResult {
  const cmd = rawCommand.trim().replace(/\s+/g, ' ');
  const next = cloneState(state);

  if (!cmd) {
    return { nextState: next, output: '', isError: false };
  }

  next.commandHistory.push(cmd);

  if (cmd === 'help' || cmd === 'kubectl help') {
    return {
      nextState: next,
      output: [
        'Supported interactive cluster commands:',
        '  kubectl get nodes | pods | deploy | svc | pvc | netpol | roles | vs',
        '  kubectl create deployment <name> --image=<img:tag> [--replicas=N]',
        '  kubectl scale deployment <name> --replicas=<N>',
        '  kubectl set image deployment/<name> <container>=<image:tag>',
        '  kubectl expose deployment <name> --port=<80> [--type=NodePort|ClusterIP]',
        '  kubectl create role <name> --verb=get,list --resource=pods',
        '  kubectl create rolebinding <name> --role=<role> --user=<user>',
        '  kubectl auth can-i <verb> <resource> --as=<user>',
        '  kubectl drain <node> [--ignore-daemonsets]',
        '  kubectl uncordon <node>',
        '  kubectl describe pod <name> | kubectl logs <pod>',
        '  kubectl rollout undo deployment/<name>',
        '  etcdctl snapshot save <file.db>',
        '  helm list | helm upgrade <release> <chart>',
        '  istioctl analyze',
      ].join('\n'),
      isError: false,
    };
  }

  // etcdctl snapshot save
  if (cmd.startsWith('etcdctl snapshot save')) {
    const parts = cmd.split(' ');
    const snapPath = parts[parts.length - 1] || '/tmp/etcd-backup.db';
    next.etcdSnapshots.push(snapPath);
    next.events.unshift(`Normal  EtcdBackup  etcd/k8s-cp-01  Snapshot saved to ${snapPath}`);
    return {
      nextState: next,
      output: `{"level":"info","msg":"created temporary db file","path":"${snapPath}.part"}\nSnapshot saved at ${snapPath}`,
      isError: false,
    };
  }

  // istioctl analyze
  if (cmd.startsWith('istioctl analyze')) {
    const msg =
      next.virtualServices.length > 0
        ? `✔ No validation issues found when analyzing namespace: default.\nActive VirtualServices: ${next.virtualServices
            .map((v) => `${v.name} (${v.v1Weight}% v1 / ${v.v2Weight}% v2, mTLS: ${v.mtlsStrict ? 'STRICT' : 'PERMISSIVE'})`)
            .join(', ')}`
        : 'Info [IST0102] (Namespace default) The namespace is enabled for automatic Envoy sidecar injection. No VirtualService rules applied yet.';
    return { nextState: next, output: msg, isError: false };
  }

  // helm list / upgrade
  if (cmd.startsWith('helm list') || cmd === 'helm ls') {
    const header = `${pad('NAME', 18)}${pad('REVISION', 10)}${pad('STATUS', 12)}CHART`;
    const rows = next.helmReleases.map(
      (r) => `${pad(r.name, 18)}${pad(String(r.revision), 10)}${pad(r.status, 12)}${r.chart}`
    );
    return { nextState: next, output: [header, ...rows].join('\n'), isError: false };
  }

  if (cmd.startsWith('helm install') || cmd.startsWith('helm upgrade')) {
    const tokens = cmd.split(' ');
    const relName = tokens[2] || 'my-app';
    const chart = tokens[3] || 'bitnami/nginx';
    const existing = next.helmReleases.find((r) => r.name === relName);
    if (existing) {
      existing.revision += 1;
      existing.chart = chart;
      existing.status = 'deployed';
    } else {
      next.helmReleases.push({ name: relName, chart, revision: 1, status: 'deployed' });
    }
    return {
      nextState: next,
      output: `Release "${relName}" has been deployed. Happy Helming!\nSTATUS: deployed\nREVISION: ${existing ? existing.revision : 1}`,
      isError: false,
    };
  }

  const normalized = cmd.replace(/^k\s+/, 'kubectl ');
  if (!normalized.startsWith('kubectl ')) {
    return {
      nextState: next,
      output: `bash: ${cmd.split(' ')[0]}: command not found. Type "help" to see supported kubectl/etcdctl/helm/istioctl commands.`,
      isError: true,
    };
  }

  const args = normalized.slice('kubectl '.length).split(' ');
  const verb = args[0];

  // kubectl get ...
  if (verb === 'get') {
    const resource = (args[1] || '').toLowerCase();
    if (resource === 'nodes' || resource === 'no' || resource === 'node') {
      const header = `${pad('NAME', 16)}${pad('STATUS', 26)}${pad('ROLES', 16)}CAPACITY`;
      const rows = next.nodes.map(
        (n) => `${pad(n.name, 16)}${pad(n.status, 26)}${pad(n.role, 16)}${n.cpuCapacity} vCPU / ${n.memCapacityGi}Gi`
      );
      return { nextState: next, output: [header, ...rows].join('\n'), isError: false };
    }
    if (resource === 'pods' || resource === 'po' || resource === 'pod') {
      if (next.pods.length === 0) {
        return { nextState: next, output: 'No resources found in default namespace.', isError: false };
      }
      const header = `${pad('NAME', 30)}${pad('READY', 8)}${pad('STATUS', 18)}${pad('RESTARTS', 10)}NODE`;
      const rows = next.pods.map(
        (p) =>
          `${pad(p.name, 30)}${pad(p.status === 'Running' ? '1/1' : '0/1', 8)}${pad(p.status, 18)}${pad(String(p.restarts), 10)}${p.node}`
      );
      return { nextState: next, output: [header, ...rows].join('\n'), isError: false };
    }
    if (resource === 'deploy' || resource === 'deployment' || resource === 'deployments') {
      const header = `${pad('NAME', 20)}${pad('READY', 10)}IMAGE`;
      const rows = next.deployments.map((d) => {
        const running = next.pods.filter((p) => p.labels.app === d.name && p.status === 'Running').length;
        return `${pad(d.name, 20)}${pad(`${running}/${d.replicas}`, 10)}${d.image}`;
      });
      return { nextState: next, output: [header, ...rows].join('\n'), isError: false };
    }
    if (resource === 'svc' || resource === 'service' || resource === 'services') {
      const header = `${pad('NAME', 18)}${pad('TYPE', 14)}${pad('CLUSTER-IP', 16)}PORT(S)`;
      const rows = next.services.map(
        (s) => `${pad(s.name, 18)}${pad(s.type, 14)}${pad(s.clusterIP, 16)}${s.port}:${s.targetPort}/TCP`
      );
      return { nextState: next, output: [header, ...rows].join('\n'), isError: false };
    }
    if (resource === 'pvc' || resource === 'persistentvolumeclaims') {
      if (next.pvcs.length === 0) return { nextState: next, output: 'No resources found in default namespace.', isError: false };
      const header = `${pad('NAME', 20)}${pad('STATUS', 10)}${pad('CAPACITY', 10)}STORAGECLASS`;
      const rows = next.pvcs.map((p) => `${pad(p.name, 20)}${pad(p.status, 10)}${pad(p.capacity, 10)}${p.storageClass}`);
      return { nextState: next, output: [header, ...rows].join('\n'), isError: false };
    }
    if (resource === 'netpol' || resource === 'networkpolicy' || resource === 'networkpolicies') {
      if (next.networkPolicies.length === 0) return { nextState: next, output: 'No resources found in default namespace.', isError: false };
      const header = `${pad('NAME', 24)}POLICY-TYPE`;
      const rows = next.networkPolicies.map((np) => `${pad(np.name, 24)}${np.defaultDeny ? 'Default-Deny Ingress' : 'Allow-List Ingress'}`);
      return { nextState: next, output: [header, ...rows].join('\n'), isError: false };
    }
    if (resource === 'roles' || resource === 'role') {
      if (next.roles.length === 0) return { nextState: next, output: 'No resources found in default namespace.', isError: false };
      const header = `${pad('NAME', 20)}${pad('RESOURCES', 18)}VERBS`;
      const rows = next.roles.map((r) => `${pad(r.name, 20)}${pad(r.resources.join(','), 18)}${r.verbs.join(',')}`);
      return { nextState: next, output: [header, ...rows].join('\n'), isError: false };
    }
    if (resource === 'vs' || resource === 'virtualservice' || resource === 'virtualservices') {
      if (next.virtualServices.length === 0) return { nextState: next, output: 'No resources found in default namespace.', isError: false };
      const header = `${pad('NAME', 22)}${pad('HOST', 18)}WEIGHTS`;
      const rows = next.virtualServices.map((v) => `${pad(v.name, 22)}${pad(v.host, 18)}v1:${v.v1Weight}% / v2:${v.v2Weight}%`);
      return { nextState: next, output: [header, ...rows].join('\n'), isError: false };
    }
    if (resource === 'events') {
      return { nextState: next, output: next.events.slice(0, 8).join('\n'), isError: false };
    }
    return { nextState: next, output: `error: the server doesn't have a resource type "${resource}"`, isError: true };
  }

  // kubectl create deployment / role / rolebinding
  if (verb === 'create') {
    const kind = (args[1] || '').toLowerCase();
    const name = args[2];
    if (!name) return { nextState: next, output: `error: name is required for kubectl create ${kind}`, isError: true };

    if (kind === 'deployment' || kind === 'deploy') {
      const imgFlag = args.find((a) => a.startsWith('--image='));
      const repFlag = args.find((a) => a.startsWith('--replicas='));
      const image = imgFlag ? imgFlag.split('=')[1] : 'nginx:1.27';
      const replicas = repFlag ? Math.max(1, Math.min(10, parseInt(repFlag.split('=')[1], 10))) : 1;
      if (next.deployments.some((d) => d.name === name)) {
        return { nextState: next, output: `Error from server (AlreadyExists): deployments.apps "${name}" already exists`, isError: true };
      }
      next.deployments.push({ name, namespace: 'default', replicas, image, selector: { app: name } });
      reconcileDeploymentPods(next, name);
      return { nextState: next, output: `deployment.apps/${name} created`, isError: false };
    }

    if (kind === 'role') {
      const verbFlag = args.find((a) => a.startsWith('--verb='));
      const resFlag = args.find((a) => a.startsWith('--resource='));
      const verbs = verbFlag ? verbFlag.split('=')[1].split(',') : ['get', 'list'];
      const resources = resFlag ? resFlag.split('=')[1].split(',') : ['pods'];
      next.roles.push({ name, namespace: 'default', verbs, resources });
      next.events.unshift(`Normal  RBAC  role/${name}  Created with verbs [${verbs.join(',')}] on [${resources.join(',')}]`);
      return { nextState: next, output: `role.rbac.authorization.k8s.io/${name} created`, isError: false };
    }

    if (kind === 'rolebinding') {
      const roleFlag = args.find((a) => a.startsWith('--role='));
      const userFlag = args.find((a) => a.startsWith('--user=') || a.startsWith('--serviceaccount='));
      const role = roleFlag ? roleFlag.split('=')[1] : 'pod-reader';
      const subject = userFlag ? userFlag.split('=')[1] : 'dev-user';
      next.roleBindings.push({ name, namespace: 'default', role, subject });
      next.events.unshift(`Normal  RBAC  rolebinding/${name}  Bound role/${role} to ${subject}`);
      return { nextState: next, output: `rolebinding.rbac.authorization.k8s.io/${name} created`, isError: false };
    }
  }

  // kubectl scale deployment <name> --replicas=N
  if (verb === 'scale') {
    const target = args[1] === 'deployment' || args[1] === 'deploy' ? args[2] : args[1]?.replace(/^deploy(ment)?\//, '');
    const repFlag = args.find((a) => a.startsWith('--replicas='));
    if (!target || !repFlag) {
      return { nextState: next, output: 'error: usage: kubectl scale deployment <name> --replicas=<N>', isError: true };
    }
    const replicas = Math.max(0, Math.min(12, parseInt(repFlag.split('=')[1], 10)));
    const dep = next.deployments.find((d) => d.name === target);
    if (!dep) {
      return { nextState: next, output: `Error from server (NotFound): deployments.apps "${target}" not found`, isError: true };
    }
    dep.replicas = replicas;
    reconcileDeploymentPods(next, target);
    return { nextState: next, output: `deployment.apps/${target} scaled`, isError: false };
  }

  // kubectl expose deployment <name> --port=80 [--type=NodePort]
  if (verb === 'expose') {
    const depName = args[2];
    const dep = next.deployments.find((d) => d.name === depName);
    if (!dep) {
      return { nextState: next, output: `Error from server (NotFound): deployments.apps "${depName || ''}" not found`, isError: true };
    }
    const portFlag = args.find((a) => a.startsWith('--port='));
    const typeFlag = args.find((a) => a.startsWith('--type='));
    const port = portFlag ? parseInt(portFlag.split('=')[1], 10) : 80;
    const type = (typeFlag ? typeFlag.split('=')[1] : 'ClusterIP') as 'ClusterIP' | 'NodePort' | 'LoadBalancer';
    if (!next.services.some((s) => s.name === depName)) {
      next.services.push({
        name: depName,
        namespace: 'default',
        type,
        clusterIP: `10.96.${20 + next.services.length}.10`,
        port,
        targetPort: port,
        selector: { app: depName },
      });
    }
    next.events.unshift(`Normal  ServiceCreated  service/${depName}  Exposed on port ${port} (${type})`);
    return { nextState: next, output: `service/${depName} exposed`, isError: false };
  }

  // kubectl set image deployment/<name> container=img
  if (verb === 'set' && args[1] === 'image') {
    const depRef = (args[2] || '').replace(/^deploy(ment)?\//, '');
    const imgAssign = args[3] || '';
    const newImage = imgAssign.includes('=') ? imgAssign.split('=')[1] : imgAssign;
    const dep = next.deployments.find((d) => d.name === depRef);
    if (!dep || !newImage) {
      return { nextState: next, output: 'error: usage: kubectl set image deployment/<name> app=<image:tag>', isError: true };
    }
    dep.image = newImage;
    next.pods.forEach((p) => {
      if (p.labels.app === depRef) {
        p.image = newImage;
        p.status = 'Running';
        p.restarts = 0;
      }
    });
    next.events.unshift(`Normal  RollingUpdate  deployment/${depRef}  Updated pod template image to ${newImage}`);
    return { nextState: next, output: `deployment.apps/${depRef} image updated`, isError: false };
  }

  // kubectl rollout undo deployment/<name>
  if (verb === 'rollout' && args[1] === 'undo') {
    const depRef = (args[2] || '').replace(/^deploy(ment)?\//, '');
    const dep = next.deployments.find((d) => d.name === depRef);
    if (!dep) return { nextState: next, output: `Error from server (NotFound): deployment "${depRef}" not found`, isError: true };
    dep.image = 'nginx:1.27';
    next.pods.forEach((p) => {
      if (p.labels.app === depRef) {
        p.image = 'nginx:1.27';
        p.status = 'Running';
        p.restarts = 0;
      }
    });
    next.events.unshift(`Normal  RolloutUndo  deployment/${depRef}  Rolled back to stable revision 1`);
    return { nextState: next, output: `deployment.apps/${depRef} rolled back`, isError: false };
  }

  // kubectl drain / uncordon <node>
  if (verb === 'drain') {
    const nodeName = args[1];
    const node = next.nodes.find((n) => n.name === nodeName);
    if (!node) return { nextState: next, output: `Error from server (NotFound): nodes "${nodeName}" not found`, isError: true };
    node.status = 'Ready,SchedulingDisabled';
    const otherWorkers = getReadyWorkers(next);
    const evicted: string[] = [];
    next.pods.forEach((p) => {
      if (p.node === nodeName) {
        evicted.push(p.name);
        p.node = otherWorkers.length > 0 ? otherWorkers[0] : '<pending>';
        p.status = otherWorkers.length > 0 ? 'Running' : 'Pending';
      }
    });
    next.events.unshift(`Normal  NodeDrained  node/${nodeName}  Evicted ${evicted.length} pod(s) cleanly`);
    return {
      nextState: next,
      output: [
        `node/${nodeName} cordoned`,
        ...evicted.map((e) => `evicting pod default/${e}`),
        `node/${nodeName} drained`,
      ].join('\n'),
      isError: false,
    };
  }

  if (verb === 'uncordon') {
    const nodeName = args[1];
    const node = next.nodes.find((n) => n.name === nodeName);
    if (!node) return { nextState: next, output: `Error from server (NotFound): nodes "${nodeName}" not found`, isError: true };
    node.status = 'Ready';
    return { nextState: next, output: `node/${nodeName} uncordoned`, isError: false };
  }

  // kubectl auth can-i <verb> <resource> --as=<user>
  if (verb === 'auth' && args[1] === 'can-i') {
    const checkVerb = args[2];
    const checkRes = args[3];
    const asFlag = args.find((a) => a.startsWith('--as='));
    const user = asFlag ? asFlag.split('=')[1] : 'system:admin';
    if (user === 'system:admin') return { nextState: next, output: 'yes', isError: false };
    const boundRoles = next.roleBindings.filter((rb) => rb.subject === user).map((rb) => rb.role);
    const allowed = next.roles.some(
      (r) => boundRoles.includes(r.name) && (r.verbs.includes(checkVerb) || r.verbs.includes('*')) && (r.resources.includes(checkRes) || r.resources.includes('*'))
    );
    return { nextState: next, output: allowed ? 'yes' : 'no', isError: false };
  }

  // kubectl describe / logs
  if (verb === 'describe') {
    const targetName = args[2] || args[1];
    const pod = next.pods.find((p) => p.name.includes(targetName || ''));
    if (!pod) return { nextState: next, output: `Error from server (NotFound): pod "${targetName}" not found`, isError: true };
    return {
      nextState: next,
      output: [
        `Name:         ${pod.name}`,
        `Namespace:    ${pod.namespace}`,
        `Node:         ${pod.node}`,
        `Image:        ${pod.image}`,
        `Status:       ${pod.status}`,
        `Restarts:     ${pod.restarts}`,
        pod.status === 'CrashLoopBackOff'
          ? 'Events:\n  Warning  BackOff  Back-off restarting failed container (bad image tag or missing env)'
          : 'Events:\n  Normal   Started  Container is healthy and passing readinessProbe',
      ].join('\n'),
      isError: false,
    };
  }

  if (verb === 'logs') {
    const targetName = args[1];
    const pod = next.pods.find((p) => p.name.includes(targetName || ''));
    if (!pod) return { nextState: next, output: `Error from server (NotFound): pod "${targetName}" not found`, isError: true };
    return {
      nextState: next,
      output:
        pod.status === 'CrashLoopBackOff'
          ? `[ERROR] Fatal startup failure in ${pod.image}: invalid config or missing entrypoint\n[EXIT] Process exited with code 1`
          : `[INFO] ${pod.name} listening on :8080\n[INFO] GET /healthz 200 OK (1.4ms)`,
      isError: false,
    };
  }

  return {
    nextState: next,
    output: `error: unknown kubectl subcommand "${verb}". Type "help" for available commands.`,
    isError: true,
  };
}

/**
 * Pure deterministic Cluster Lab simulation calculator.
 * Computes live pod placement, HPA autoscaling, failover rescheduling, Istio canary traffic split,
 * and auto-generated YAML manifests.
 */
export function computeClusterLabSnapshot(config: ClusterLabConfig): ClusterLabSnapshot {
  const healthyWorkers: string[] = ['worker-1'];
  if (config.node2Healthy) healthyWorkers.push('worker-2');
  if (config.node3Healthy) healthyWorkers.push('worker-3');

  // Compute HPA recommendation assuming each pod cleanly serves 60 RPS at 70% CPU target
  const hpaRecommended = Math.max(2, Math.min(6, Math.ceil(config.trafficRps / 60)));
  const effectiveReplicas = config.hpaEnabled
    ? Math.max(config.desiredReplicas, hpaRecommended)
    : config.desiredReplicas;

  const avgCpuPct = Math.min(99, Math.round((config.trafficRps / (effectiveReplicas * 65)) * 75));

  const v2Count =
    config.routingMode === 'istio-canary' && effectiveReplicas >= 2
      ? Math.max(1, Math.round((effectiveReplicas * config.canaryPercent) / 100))
      : 0;
  const v1Count = Math.max(1, effectiveReplicas - v2Count);

  const v1TrafficPct = config.routingMode === 'istio-canary' ? 100 - config.canaryPercent : 100;
  const v2TrafficPct = config.routingMode === 'istio-canary' ? config.canaryPercent : 0;

  const pods: ClusterLabSnapshot['pods'] = [];
  for (let i = 0; i < effectiveReplicas; i++) {
    const version: 'v1' | 'v2' = i >= v1Count ? 'v2' : 'v1';
    const node = healthyWorkers[i % healthyWorkers.length];
    const isCrashed = config.podCrashedIndex === i;
    const status: 'Running' | 'CrashLoopBackOff' | 'Pending' = isCrashed ? 'CrashLoopBackOff' : 'Running';
    const poolSize = version === 'v1' ? v1Count : Math.max(1, v2Count);
    const trafficSharePct =
      status === 'Running' && !config.networkPolicyDeny
        ? Math.round((version === 'v1' ? v1TrafficPct : v2TrafficPct) / poolSize)
        : 0;

    pods.push({
      id: `pod-${i + 1}`,
      name: `checkout-${version}-${i + 1}`,
      node,
      version,
      status,
      cpuPct: isCrashed ? 0 : Math.min(99, avgCpuPct + ((i % 3) * 4 - 4)),
      trafficSharePct,
    });
  }

  const events: string[] = [];
  if (!config.node2Healthy) {
    events.push('Warning  NodeNotReady  worker-2 unreachable — ReplicaSet controller rescheduled evicted pods');
  }
  if (!config.node3Healthy) {
    events.push('Warning  NodeNotReady  worker-3 drained — kube-scheduler placed pods onto remaining Ready nodes');
  }
  if (config.hpaEnabled && hpaRecommended > config.desiredReplicas) {
    events.push(
      `Normal  SuccessfulRescale  HPA scaled deployment/checkout from ${config.desiredReplicas} to ${effectiveReplicas} (CPU ${avgCpuPct}% > 70% target)`
    );
  }
  if (config.podCrashedIndex !== null && config.podCrashedIndex < effectiveReplicas) {
    events.push(
      `Warning  Unhealthy  pod/checkout-${pods[config.podCrashedIndex].version}-${config.podCrashedIndex + 1} failed readinessProbe — removed from Service Endpoints`
    );
  }
  if (config.networkPolicyDeny) {
    events.push('Warning  PolicyDrop  NetworkPolicy default-deny-ingress blocking external traffic until allow rule matches');
  }
  if (config.routingMode === 'istio-canary') {
    events.push(
      `Normal  IstioMesh  Envoy sidecars splitting traffic ${v1TrafficPct}% v1 / ${v2TrafficPct}% v2 (${config.mtlsStrict ? 'STRICT mTLS' : 'PERMISSIVE mTLS'})`
    );
  }
  if (events.length === 0) {
    events.push(
      `Normal  Reconciled  All ${effectiveReplicas} pod(s) healthy across ${healthyWorkers.length} Ready worker nodes (${config.trafficRps} RPS)`
    );
  }

  const generatedYaml =
    config.routingMode === 'istio-canary'
      ? `apiVersion: networking.istio.io/v1beta1
kind: VirtualService
metadata:
  name: checkout-canary
spec:
  hosts: ["checkout.prod.svc.cluster.local"]
  http:
  - route:
    - destination:
        host: checkout
        subset: v1
      weight: ${v1TrafficPct}
    - destination:
        host: checkout
        subset: v2
      weight: ${v2TrafficPct}
---
apiVersion: security.istio.io/v1beta1
kind: PeerAuthentication
metadata:
  name: default
spec:
  mtls:
    mode: ${config.mtlsStrict ? 'STRICT' : 'PERMISSIVE'}`
      : `apiVersion: apps/v1
kind: Deployment
metadata:
  name: checkout
spec:
  replicas: ${effectiveReplicas}
  selector:
    matchLabels:
      app: checkout
  template:
    metadata:
      labels:
        app: checkout
    spec:
      containers:
      - name: checkout
        image: ghcr.io/acme/checkout:v1.8
        ports:
        - containerPort: 8080
        resources:
          requests: { cpu: "250m", memory: "256Mi" }
          limits:   { cpu: "500m", memory: "512Mi" }`;

  return {
    effectiveReplicas,
    hpaRecommended,
    avgCpuPct,
    healthyWorkerCount: healthyWorkers.length,
    pods,
    v1TrafficPct,
    v2TrafficPct,
    blockedConnections: config.networkPolicyDeny,
    events,
    generatedYaml,
  };
}

export function flattenLessons(modules: CourseModule[]): Lesson[] {
  return modules.flatMap((m) => m.lessons);
}

export function getModuleCompletion(module: CourseModule, completedLessonIds: string[]): { done: number; total: number } {
  const done = module.lessons.filter((l) => completedLessonIds.includes(l.id)).length;
  return { done, total: module.lessons.length };
}

export function searchLessons(modules: CourseModule[], query: string): Lesson[] {
  const q = query.trim().toLowerCase();
  const all = flattenLessons(modules);
  if (!q) return all.slice(0, 10);
  return all.filter(
    (l) =>
      l.title.toLowerCase().includes(q) ||
      l.subtitle.toLowerCase().includes(q) ||
      l.ckaDomain.toLowerCase().includes(q) ||
      l.objectives.some((o) => o.toLowerCase().includes(q)) ||
      l.steps.some((s) => s.title.toLowerCase().includes(q) || (s.command && s.command.toLowerCase().includes(q)))
  );
}
