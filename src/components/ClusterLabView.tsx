import { useMemo, useState } from 'react';
import { Activity, AlertTriangle, RotateCcw, ShieldCheck } from 'lucide-react';
import { computeClusterLabSnapshot } from '../engine/k8sSimulator';
import type { ClusterLabConfig } from '../types/k8s';

const INITIAL_CONFIG: ClusterLabConfig = {
  desiredReplicas: 3,
  trafficRps: 140,
  hpaEnabled: true,
  node2Healthy: true,
  node3Healthy: true,
  routingMode: 'ingress',
  canaryPercent: 20,
  mtlsStrict: true,
  networkPolicyDeny: false,
  podCrashedIndex: null,
};

export function ClusterLabView() {
  const [config, setConfig] = useState<ClusterLabConfig>(INITIAL_CONFIG);
  const snap = useMemo(() => computeClusterLabSnapshot(config), [config]);

  const workers = [
    { name: 'worker-1', healthy: true, x: 560, y: 82 },
    { name: 'worker-2', healthy: config.node2Healthy, x: 560, y: 208 },
    { name: 'worker-3', healthy: config.node3Healthy, x: 560, y: 334 },
  ];

  return (
    <div className="flex-1 min-w-0 p-4 lg:p-6">
      <div className="max-w-[1380px] mx-auto space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono text-[#665F55] dark:text-[#A39A8E]">
              Live Cluster Simulator · Reconciliation, HPA, Failover &amp; Istio Canary
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#1D1B18] dark:text-[#F2ECE4]">
              Interactive Kubernetes Cluster Lab
            </h1>
            <p className="text-sm text-[#5C554C] dark:text-[#B5ACA0]">
              Adjust replicas, inject worker node failures, spike traffic for HPA autoscaling, or switch to Istio Canary routing with STRICT mTLS.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfig(INITIAL_CONFIG)}
            className="ink-btn flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#1D1B18] dark:border-[#4A453D] bg-[#FCF9F4] dark:bg-[#1E1D1A] text-xs font-semibold text-[#1D1B18] dark:text-[#F2ECE4] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Simulation</span>
          </button>
        </div>

        {/* Two-Zone Sandbox Layout: Large Interactive Stage (Left) + Control Deck (Right) */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_370px] gap-5 items-start">
          {/* Left Interactive Visual Stage */}
          <div className="space-y-5 min-w-0">
            <div className="rounded-2xl border border-[#DDD2C4] dark:border-[#2E2B26] iso-canvas-bg overflow-hidden">
              {/* Live Telemetry Strip */}
              <div className="p-3.5 border-b border-[#E7DDD0] dark:border-[#282621] bg-[#FCF9F4]/90 dark:bg-[#1E1D1A]/90 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#302D27] bg-[#FAF6F0] dark:bg-[#171613]">
                  <div className="text-[11px] text-[#665F55] dark:text-[#A39A8E]">Active Pods</div>
                  <div
                    data-testid="lab-pod-count"
                    className="text-sm font-mono font-bold tabular-nums text-[#365314] dark:text-[#C5E6A6]"
                  >
                    {snap.pods.filter((p) => p.status === 'Running').length} / {snap.effectiveReplicas} Ready
                  </div>
                </div>
                <div className="px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#302D27] bg-[#FAF6F0] dark:bg-[#171613]">
                  <div className="text-[11px] text-[#665F55] dark:text-[#A39A8E]">Avg Pod CPU</div>
                  <div
                    className={`text-sm font-mono font-bold tabular-nums ${
                      snap.avgCpuPct > 75
                        ? 'text-[#B45309] dark:text-[#FBBF24]'
                        : 'text-[#1D1B18] dark:text-[#F2ECE4]'
                    }`}
                  >
                    {snap.avgCpuPct}% ({config.trafficRps} RPS)
                  </div>
                </div>
                <div className="px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#302D27] bg-[#FAF6F0] dark:bg-[#171613]">
                  <div className="text-[11px] text-[#665F55] dark:text-[#A39A8E]">Healthy Workers</div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#1D1B18] dark:text-[#F2ECE4]">
                    {snap.healthyWorkerCount} / 3 Ready
                  </div>
                </div>
                <div className="px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#302D27] bg-[#FAF6F0] dark:bg-[#171613]">
                  <div className="text-[11px] text-[#665F55] dark:text-[#A39A8E]">Traffic Split</div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#5B21B6] dark:text-[#C4B5FD]">
                    {snap.blockedConnections
                      ? 'DENIED (NetPol)'
                      : config.routingMode === 'istio-canary'
                      ? `${snap.v1TrafficPct}% v1 / ${snap.v2TrafficPct}% v2`
                      : `100% (${config.routingMode})`}
                  </div>
                </div>
              </div>

              {/* Dynamic SVG Cluster Topology */}
              <div className="p-4">
                <svg
                  viewBox="0 0 820 420"
                  role="img"
                  aria-label="Live simulated Kubernetes cluster topology"
                  className="w-full h-auto min-h-[340px]"
                >
                  {/* Edge Traffic Paths from Gateway to Healthy Workers */}
                  {workers.map((w) => {
                    const nodePods = snap.pods.filter((p) => p.node === w.name);
                    const isBlocked = snap.blockedConnections || !w.healthy;
                    const stroke = isBlocked
                      ? '#DC2626'
                      : config.routingMode === 'istio-canary' && config.mtlsStrict
                      ? '#7C3AED'
                      : '#4F772D';
                    const d = `M 305 210 C 390 210, 415 ${w.y}, 470 ${w.y}`;
                    return (
                      <g key={`edge-${w.name}`}>
                        <path
                          d={d}
                          fill="none"
                          stroke={stroke}
                          strokeWidth={nodePods.length > 0 && !isBlocked ? 2.4 : 1.5}
                          strokeDasharray={isBlocked ? '6 5' : '8 6'}
                          className={!isBlocked && nodePods.length > 0 ? 'animate-k8s-dash' : undefined}
                          opacity={isBlocked ? 0.55 : 0.9}
                        />
                        {!isBlocked && nodePods.length > 0 && (
                          <circle r="4.2" fill={stroke} stroke="#FCF9F4" strokeWidth="1.2">
                            <animateMotion dur="1.7s" repeatCount="indefinite" path={d} />
                          </circle>
                        )}
                      </g>
                    );
                  })}

                  {/* External Traffic -> Gateway */}
                  <path
                    d="M 110 210 L 210 210"
                    fill="none"
                    stroke={snap.blockedConnections ? '#DC2626' : '#D97706'}
                    strokeWidth="2.4"
                    strokeDasharray="8 6"
                    className={!snap.blockedConnections ? 'animate-k8s-dash' : undefined}
                  />

                  {/* Control Plane -> Gateway / Workers sync line */}
                  <path
                    d="M 255 95 L 255 162"
                    fill="none"
                    stroke="#0284C7"
                    strokeWidth="1.8"
                    strokeDasharray="5 4"
                    className="animate-k8s-dash"
                  />

                  {/* Control Plane Block */}
                  <g transform="translate(175, 22)">
                    <rect
                      width="160"
                      height="72"
                      rx="10"
                      fill="#E0F2FE"
                      stroke="#1D1B18"
                      strokeWidth="1.6"
                    />
                    <text x="14" y="24" fontSize="11.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif" fill="#1D1B18">
                      Control Plane
                    </text>
                    <text x="14" y="42" fontSize="9.8" fontFamily="JetBrains Mono, monospace" fill="#0369A1">
                      API · etcd · Scheduler
                    </text>
                    <text x="14" y="58" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#3B3630">
                      HPA: {config.hpaEnabled ? `ON (target 70%)` : 'OFF'}
                    </text>
                  </g>

                  {/* Traffic Source */}
                  <g transform="translate(18, 174)">
                    <rect width="92" height="72" rx="10" fill="#FCF9F4" stroke="#1D1B18" strokeWidth="1.6" />
                    <text x="46" y="30" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1D1B18">
                      Clients
                    </text>
                    <text x="46" y="48" textAnchor="middle" fontSize="10.5" fontFamily="JetBrains Mono, monospace" fill="#B45309">
                      {config.trafficRps} RPS
                    </text>
                  </g>

                  {/* Routing Gateway / Service / Istio Mesh Box */}
                  <g transform="translate(210, 162)">
                    <rect
                      width="140"
                      height="96"
                      rx="10"
                      fill={
                        snap.blockedConnections
                          ? '#FEE2E2'
                          : config.routingMode === 'istio-canary'
                          ? '#EDE9FE'
                          : '#FEF9C3'
                      }
                      stroke="#1D1B18"
                      strokeWidth="1.6"
                    />
                    <text x="70" y="26" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1D1B18">
                      {config.routingMode === 'istio-canary'
                        ? 'Istio VirtualSvc'
                        : config.routingMode === 'ingress'
                        ? 'NGINX Ingress'
                        : 'ClusterIP Svc'}
                    </text>
                    <text x="70" y="46" textAnchor="middle" fontSize="9.8" fontFamily="JetBrains Mono, monospace" fill="#4B443B">
                      {snap.blockedConnections
                        ? 'NetPol: DENY ALL'
                        : config.routingMode === 'istio-canary'
                        ? `v1:${snap.v1TrafficPct}% / v2:${snap.v2TrafficPct}%`
                        : 'Round-Robin L4/L7'}
                    </text>
                    <text x="70" y="68" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#5B21B6">
                      {config.routingMode === 'istio-canary'
                        ? config.mtlsStrict
                          ? 'mTLS: STRICT'
                          : 'mTLS: PERMISSIVE'
                        : 'kube-proxy IPVS'}
                    </text>
                  </g>

                  {/* Worker Nodes & Live Scheduled Pods */}
                  {workers.map((w) => {
                    const nodePods = snap.pods.filter((p) => p.node === w.name);
                    return (
                      <g key={w.name} transform={`translate(470, ${w.y - 54})`}>
                        <rect
                          width="330"
                          height="108"
                          rx="12"
                          fill={w.healthy ? '#FCF9F4' : '#FEE2E2'}
                          stroke={w.healthy ? '#1D1B18' : '#DC2626'}
                          strokeWidth="1.6"
                          strokeDasharray={w.healthy ? undefined : '5 4'}
                        />
                        <text x="14" y="22" fontSize="11.5" fontWeight="700" fill="#1D1B18">
                          {w.name}
                        </text>
                        <text
                          x="316"
                          y="22"
                          textAnchor="end"
                          fontSize="10"
                          fontWeight="600"
                          fontFamily="JetBrains Mono, monospace"
                          fill={w.healthy ? '#365314' : '#DC2626'}
                        >
                          {w.healthy ? `Ready · ${nodePods.length} pod(s)` : 'NotReady (Drained)'}
                        </text>

                        {w.healthy ? (
                          nodePods.map((pod, idx) => {
                            const px = 14 + (idx % 3) * 102;
                            const py = 34 + Math.floor(idx / 3) * 34;
                            const isCrash = pod.status === 'CrashLoopBackOff';
                            return (
                              <g key={pod.id} transform={`translate(${px}, ${py})`}>
                                <rect
                                  width="96"
                                  height="30"
                                  rx="6"
                                  fill={
                                    isCrash
                                      ? '#FCA5A5'
                                      : pod.version === 'v2'
                                      ? '#DDD6FE'
                                      : '#E9F5DB'
                                  }
                                  stroke="#1D1B18"
                                  strokeWidth="1.2"
                                />
                                <text
                                  x="7"
                                  y="13"
                                  fontSize="9.2"
                                  fontWeight="700"
                                  fontFamily="JetBrains Mono, monospace"
                                  fill="#1D1B18"
                                >
                                  {pod.version} · {isCrash ? 'CRASH' : `${pod.cpuPct}%`}
                                </text>
                                <text
                                  x="7"
                                  y="24.5"
                                  fontSize="8.5"
                                  fontFamily="JetBrains Mono, monospace"
                                  fill="#4B443B"
                                >
                                  {isCrash
                                    ? 'Removed LB'
                                    : config.routingMode === 'istio-canary'
                                    ? `Envoy · ${pod.trafficSharePct}%`
                                    : `Traffic ${pod.trafficSharePct}%`}
                                </text>
                              </g>
                            );
                          })
                        ) : (
                          <text
                            x="165"
                            y="68"
                            textAnchor="middle"
                            fontSize="10.5"
                            fontFamily="JetBrains Mono, monospace"
                            fill="#991B1B"
                          >
                            All workloads evacuated to surviving nodes
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Live Reconciliation Event Log + Generated YAML */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-[#DDD2C4] dark:border-[#2E2B26] bg-[#FCF9F4] dark:bg-[#1C1B18] p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#1D1B18] dark:text-[#F2ECE4]">
                  <Activity className="w-4 h-4 text-[#4F772D] dark:text-[#C5E6A6]" />
                  <span>Cluster Reconciliation Events</span>
                </div>
                <ul className="space-y-2 text-xs font-mono text-[#3B3630] dark:text-[#D1C9BE]">
                  {snap.events.map((ev, i) => (
                    <li
                      key={i}
                      className="p-2.5 rounded-lg bg-[#FAF6F0] dark:bg-[#171613] border border-[#E5DACB] dark:border-[#2B2823] leading-relaxed"
                    >
                      {ev}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-[#1D1B18] dark:border-[#36322C] bg-[#161513] text-[#F2ECE4] p-4 space-y-2">
                <div className="text-xs font-mono text-[#A39A8E]">
                  Live Generated Manifest ({config.routingMode === 'istio-canary' ? 'Istio VirtualService' : 'Deployment'})
                </div>
                <pre className="text-[11.5px] font-mono text-[#C5E6A6] overflow-x-auto leading-relaxed">
                  {snap.generatedYaml}
                </pre>
              </div>
            </div>
          </div>

          {/* Right Control & Chaos Deck */}
          <aside className="rounded-2xl border border-[#DDD2C4] dark:border-[#2E2B26] bg-[#FCF9F4] dark:bg-[#1C1B18] p-5 space-y-5">
            <h2 className="text-base font-bold text-[#1D1B18] dark:text-[#F2ECE4]">
              Cluster Controls &amp; Fault Injection
            </h2>

            {/* Desired Replicas Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="replicas-slider" className="font-semibold text-[#1D1B18] dark:text-[#F2ECE4]">
                  Desired Replicas
                </label>
                <span className="font-mono font-bold tabular-nums text-[#4F772D] dark:text-[#C5E6A6]">
                  {config.desiredReplicas} pods
                </span>
              </div>
              <input
                id="replicas-slider"
                type="range"
                min={1}
                max={6}
                value={config.desiredReplicas}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, desiredReplicas: Number(e.target.value) }))
                }
                className="w-full accent-[#4F772D] cursor-pointer"
              />
            </div>

            {/* Incoming Traffic Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="rps-slider" className="font-semibold text-[#1D1B18] dark:text-[#F2ECE4]">
                  Incoming Traffic Load
                </label>
                <span className="font-mono font-bold tabular-nums text-[#B45309] dark:text-[#FBBF24]">
                  {config.trafficRps} RPS
                </span>
              </div>
              <input
                id="rps-slider"
                type="range"
                min={20}
                max={360}
                step={20}
                value={config.trafficRps}
                onChange={(e) => setConfig((c) => ({ ...c, trafficRps: Number(e.target.value) }))}
                className="w-full accent-[#D97706] cursor-pointer"
              />
            </div>

            {/* Routing Mode Selector */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#1D1B18] dark:text-[#F2ECE4]">
                Traffic Routing Architecture
              </div>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#EFE5D8] dark:bg-[#171613]">
                {(
                  [
                    { id: 'clusterip', label: 'ClusterIP' },
                    { id: 'ingress', label: 'Ingress' },
                    { id: 'istio-canary', label: 'Istio Canary' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, routingMode: mode.id }))}
                    className={`py-1.5 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      config.routingMode === mode.id
                        ? 'bg-[#FCF9F4] dark:bg-[#2C2A25] text-[#1D1B18] dark:text-[#F2ECE4] shadow-sm'
                        : 'text-[#665F55] dark:text-[#A39A8E]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Istio Canary Controls */}
            {config.routingMode === 'istio-canary' && (
              <div className="p-3.5 rounded-xl border border-[#D4C7E8] dark:border-[#3A3248] bg-[#F1ECF8] dark:bg-[#231F2C] space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="canary-slider" className="font-semibold text-[#5B21B6] dark:text-[#C4B5FD]">
                    Canary v2 Weight
                  </label>
                  <span className="font-mono font-bold tabular-nums text-[#5B21B6] dark:text-[#C4B5FD]">
                    {config.canaryPercent}% v2
                  </span>
                </div>
                <input
                  id="canary-slider"
                  type="range"
                  min={10}
                  max={90}
                  step={10}
                  value={config.canaryPercent}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, canaryPercent: Number(e.target.value) }))
                  }
                  className="w-full accent-[#7C3AED] cursor-pointer"
                />
                <label className="flex items-center justify-between text-xs text-[#2F2A3A] dark:text-[#DDD6FE] cursor-pointer">
                  <span className="flex items-center gap-1.5 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>PeerAuthentication STRICT mTLS</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={config.mtlsStrict}
                    onChange={(e) => setConfig((c) => ({ ...c, mtlsStrict: e.target.checked }))}
                    className="accent-[#7C3AED]"
                  />
                </label>
              </div>
            )}

            {/* Toggles: HPA & NetworkPolicy */}
            <div className="space-y-2.5 pt-1 border-t border-[#E5DACB] dark:border-[#2B2823]">
              <label className="flex items-center justify-between text-xs text-[#1D1B18] dark:text-[#F2ECE4] cursor-pointer">
                <span className="font-medium">HorizontalPodAutoscaler (HPA 70%)</span>
                <input
                  type="checkbox"
                  checked={config.hpaEnabled}
                  onChange={(e) => setConfig((c) => ({ ...c, hpaEnabled: e.target.checked }))}
                  className="accent-[#4F772D]"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-[#1D1B18] dark:text-[#F2ECE4] cursor-pointer">
                <span className="font-medium">NetworkPolicy Default-Deny Ingress</span>
                <input
                  type="checkbox"
                  checked={config.networkPolicyDeny}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, networkPolicyDeny: e.target.checked }))
                  }
                  className="accent-[#DC2626]"
                />
              </label>
            </div>

            {/* Chaos / Fault Injection Buttons */}
            <div className="space-y-2 pt-2 border-t border-[#E5DACB] dark:border-[#2B2823]">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1D1B18] dark:text-[#F2ECE4]">
                <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
                <span>Chaos &amp; Failure Drills</span>
              </div>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, node2Healthy: !c.node2Healthy }))}
                  className={`ink-btn w-full py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                    config.node2Healthy
                      ? 'border-[#1D1B18] dark:border-[#4A453D] bg-[#FAF6F0] dark:bg-[#24221E] text-[#1D1B18] dark:text-[#F2ECE4]'
                      : 'border-[#991B1B] bg-[#FEE2E2] text-[#991B1B]'
                  }`}
                >
                  {config.node2Healthy ? 'Fail / Drain worker-2' : 'Restore worker-2 to Ready'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, node3Healthy: !c.node3Healthy }))}
                  className={`ink-btn w-full py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                    config.node3Healthy
                      ? 'border-[#1D1B18] dark:border-[#4A453D] bg-[#FAF6F0] dark:bg-[#24221E] text-[#1D1B18] dark:text-[#F2ECE4]'
                      : 'border-[#991B1B] bg-[#FEE2E2] text-[#991B1B]'
                  }`}
                >
                  {config.node3Healthy ? 'Fail / Drain worker-3' : 'Restore worker-3 to Ready'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfig((c) => ({ ...c, podCrashedIndex: c.podCrashedIndex === 0 ? null : 0 }))
                  }
                  className={`ink-btn w-full py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                    config.podCrashedIndex === null
                      ? 'border-[#1D1B18] dark:border-[#4A453D] bg-[#FAF6F0] dark:bg-[#24221E] text-[#1D1B18] dark:text-[#F2ECE4]'
                      : 'border-[#92400E] bg-[#FEF3C7] text-[#92400E]'
                  }`}
                >
                  {config.podCrashedIndex === null
                    ? 'Inject Pod 1 Readiness Failure'
                    : 'Heal Pod 1 Readiness Probe'}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
