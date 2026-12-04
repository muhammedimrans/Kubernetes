import { useState } from 'react';
import { Code2, Copy, Check, Pause, Play, RotateCcw } from 'lucide-react';
import type { DiagramEdge, DiagramNode, EdgeKind, LessonStep, NodeStatus } from '../types/k8s';

interface IsometricDiagramProps {
  step: LessonStep;
  paused: boolean;
  animSeed: number;
  onTogglePause: () => void;
  onReplay: () => void;
}

const EDGE_COLORS: Record<EdgeKind, { stroke: string; dot: string; label: string }> = {
  request: { stroke: '#D97706', dot: '#EA580C', label: 'request' },
  reconcile: { stroke: '#4F772D', dot: '#65A30D', label: 'reconcile' },
  sync: { stroke: '#0284C7', dot: '#0EA5E9', label: 'watch / sync' },
  mtls: { stroke: '#7C3AED', dot: '#8B5CF6', label: 'mTLS encrypted' },
  blocked: { stroke: '#DC2626', dot: '#EF4444', label: 'blocked / failed' },
};

function getNodePalette(kind: DiagramNode['kind'], status: NodeStatus = 'idle') {
  if (status === 'error') {
    return { top: '#FEE2E2', left: '#FCA5A5', right: '#F87171', border: '#991B1B', accent: '#DC2626' };
  }
  if (status === 'warning') {
    return { top: '#FEF3C7', left: '#FDE68A', right: '#FCD34D', border: '#92400E', accent: '#D97706' };
  }
  if (status === 'dim') {
    return { top: '#EFEAE3', left: '#DFD8CE', right: '#D1C8BC', border: '#8C8378', accent: '#78716C' };
  }
  if (status === 'active') {
    return { top: '#E9F5DB', left: '#CFE8B4', right: '#B5D993', border: '#1D1B18', accent: '#3F6212' };
  }
  if (kind === 'etcd' || kind === 'volume') {
    return { top: '#E0F2FE', left: '#BAE6FD', right: '#7DD3FC', border: '#1D1B18', accent: '#0369A1' };
  }
  if (kind === 'envoy' || kind === 'rbac') {
    return { top: '#EDE9FE', left: '#DDD6FE', right: '#C4B5FD', border: '#1D1B18', accent: '#6D28D9' };
  }
  if (kind === 'ingress' || kind === 'service') {
    return { top: '#FEF9C3', left: '#FEF08A', right: '#FDE047', border: '#1D1B18', accent: '#A16207' };
  }
  return { top: '#FCF9F4', left: '#EAE0D3', right: '#DDD2C4', border: '#1D1B18', accent: '#3B3630' };
}

function getKindGlyph(kind: DiagramNode['kind']): string {
  switch (kind) {
    case 'client':
      return 'CLI';
    case 'apiserver':
      return 'API';
    case 'etcd':
      return 'ETCD';
    case 'scheduler':
      return 'SCH';
    case 'controller':
      return 'CTL';
    case 'node':
      return 'NODE';
    case 'pod':
      return 'POD';
    case 'service':
      return 'SVC';
    case 'ingress':
      return 'ING';
    case 'envoy':
      return 'MESH';
    case 'volume':
      return 'VOL';
    case 'config':
      return 'YAML';
    case 'rbac':
      return 'SEC';
    case 'coredns':
      return 'DNS';
    case 'helm':
      return 'HELM';
  }
}

function IsometricBlock({ node }: { node: DiagramNode }) {
  const pal = getNodePalette(node.kind, node.status);
  const w = 42;
  const h = 18;
  const depth = node.kind === 'etcd' || node.kind === 'volume' ? 20 : 14;

  return (
    <g transform={`translate(${node.x}, ${node.y})`} className="transition-all duration-300">
      {/* Subtle ambient isometric floor shadow */}
      <polygon
        points={`0,${depth + h + 6} ${w + 5},${depth + 6} 0,${depth - h + 6} ${-w - 5},${depth + 6}`}
        fill="rgba(29, 27, 24, 0.09)"
      />

      {/* Left isometric face */}
      <polygon
        points={`${-w},0 0,${h} 0,${h + depth} ${-w},${depth}`}
        fill={pal.left}
        stroke={pal.border}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Right isometric face */}
      <polygon
        points={`0,${h} ${w},0 ${w},${depth} 0,${h + depth}`}
        fill={pal.right}
        stroke={pal.border}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Top isometric diamond face */}
      <polygon
        points={`0,${-h} ${w},0 0,${h} ${-w},0`}
        fill={pal.top}
        stroke={pal.border}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Inner technical detail ring on top face */}
      <polygon
        points={`0,${-h + 5.5} ${w - 12},0 0,${h - 5.5} ${-w + 12},0`}
        fill="none"
        stroke={pal.accent}
        strokeOpacity="0.35"
        strokeWidth="1"
      />

      {/* Kind tag centered on top surface */}
      <text
        x="0"
        y="3.5"
        textAnchor="middle"
        fontSize="9.5"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
        fill={pal.accent}
      >
        {getKindGlyph(node.kind)}
      </text>

      {/* Optional top annotation callout */}
      {node.annotation && (
        <g transform="translate(0, -34)">
          <rect
            x="-74"
            y="-11"
            width="148"
            height="20"
            rx="5"
            fill="#FCF9F4"
            stroke="#1D1B18"
            strokeWidth="1.2"
          />
          <text
            x="0"
            y="2.5"
            textAnchor="middle"
            fontSize="9.8"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            fill="#1D1B18"
          >
            {node.annotation}
          </text>
        </g>
      )}

      {/* Primary Node Label below block */}
      <g transform={`translate(0, ${h + depth + 14})`}>
        <rect
          x="-66"
          y="-11"
          width="132"
          height={node.sublabel ? 29 : 20}
          rx="5"
          fill="#FCF9F4"
          fillOpacity="0.97"
          stroke={node.status === 'error' ? '#DC2626' : '#1D1B18'}
          strokeWidth="1.3"
        />
        <text
          x="0"
          y="1"
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          fontFamily="Plus Jakarta Sans, sans-serif"
          fill="#1D1B18"
        >
          {node.label}
        </text>
        {node.sublabel && (
          <text
            x="0"
            y="12.5"
            textAnchor="middle"
            fontSize="9.2"
            fontFamily="JetBrains Mono, monospace"
            fill="#5C554C"
          >
            {node.sublabel}
          </text>
        )}
      </g>
    </g>
  );
}

function DiagramPath({
  edge,
  nodes,
  paused,
  animSeed,
}: {
  edge: DiagramEdge;
  nodes: DiagramNode[];
  paused: boolean;
  animSeed: number;
}) {
  const src = nodes.find((n) => n.id === edge.from);
  const dst = nodes.find((n) => n.id === edge.to);
  if (!src || !dst) return null;

  const style = EDGE_COLORS[edge.kind];
  const mx = (src.x + dst.x) / 2;
  const my = (src.y + dst.y) / 2;
  const dx = dst.x - src.x;
  const dy = dst.y - src.y;
  // Gentle curved path so overlapping bidirectional links stay distinct
  const cx = mx - dy * 0.08;
  const cy = my + dx * 0.05;
  const d = `M ${src.x} ${src.y} Q ${cx} ${cy} ${dst.x} ${dst.y}`;

  return (
    <g>
      <path
        d={d}
        fill="none"
        stroke={style.stroke}
        strokeWidth="2.2"
        strokeDasharray={edge.dashed ? '6 5' : edge.animated ? '8 6' : undefined}
        className={edge.animated && !paused ? 'animate-k8s-dash' : undefined}
        opacity={edge.kind === 'blocked' ? 0.85 : 0.92}
      />

      {edge.animated && !paused && (
        <circle r="4.5" fill={style.dot} stroke="#FCF9F4" strokeWidth="1.5">
          <animateMotion
            key={`${edge.id}-${animSeed}`}
            dur="1.8s"
            repeatCount="indefinite"
            path={d}
          />
        </circle>
      )}

      {edge.label && (
        <g transform={`translate(${cx}, ${cy - 8})`}>
          <rect
            x={-Math.max(36, edge.label.length * 3.6 + 10)}
            y="-10"
            width={Math.max(72, edge.label.length * 7.2 + 20)}
            height="19"
            rx="4"
            fill="#FCF9F4"
            stroke={style.stroke}
            strokeWidth="1"
          />
          <text
            x="0"
            y="2.5"
            textAnchor="middle"
            fontSize="9.8"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            fill="#1D1B18"
          >
            {edge.label}
          </text>
        </g>
      )}
    </g>
  );
}

export function IsometricDiagram({
  step,
  paused,
  animSeed,
  onTogglePause,
  onReplay,
}: IsometricDiagramProps) {
  const [showCodeDrawer, setShowCodeDrawer] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'cmd' | 'yaml' | null>(null);

  const activeEdgeKinds = Array.from(new Set(step.edges.map((e) => e.kind)));
  const hasCode = Boolean(step.command || step.yaml);

  const handleCopy = (text: string, key: 'cmd' | 'yaml') => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  return (
    <div
      className={`rounded-xl border border-[#DDD2C4] dark:border-[#2E2B26] iso-canvas-bg overflow-hidden flex flex-col ${
        paused ? 'paused-anim' : ''
      }`}
    >
      {/* Top Metric Strip + Playback Controls */}
      <div className="p-3.5 border-b border-[#E7DDD0] dark:border-[#282621] bg-[#FCF9F4]/85 dark:bg-[#1E1D1A]/85 space-y-2.5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {step.metrics.map((m) => (
            <div
              key={m.label}
              className="px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#302D27] bg-[#FAF6F0] dark:bg-[#171613]"
            >
              <div className="text-[11px] font-medium text-[#665F55] dark:text-[#A39A8E] truncate">
                {m.label}
              </div>
              <div
                className={`text-xs font-mono font-semibold tabular-nums truncate mt-0.5 ${
                  m.tone === 'good'
                    ? 'text-[#365314] dark:text-[#B5E48C]'
                    : m.tone === 'warn'
                    ? 'text-[#B45309] dark:text-[#FBBF24]'
                    : m.tone === 'bad'
                    ? 'text-[#B91C1C] dark:text-[#F87171]'
                    : 'text-[#1D1B18] dark:text-[#F2ECE4]'
                }`}
              >
                {m.value}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-3.5 text-[#5C554C] dark:text-[#A39A8E]">
            {(activeEdgeKinds.length > 0 ? activeEdgeKinds : (['request', 'reconcile', 'sync'] as EdgeKind[])).map(
              (kind) => (
                <span key={kind} className="flex items-center gap-1.5 font-mono text-[11px]">
                  <span
                    aria-hidden="true"
                    className="w-3 h-0.5 inline-block rounded-full"
                    style={{ backgroundColor: EDGE_COLORS[kind].stroke }}
                  />
                  <span>{EDGE_COLORS[kind].label}</span>
                </span>
              )
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasCode && (
              <button
                type="button"
                onClick={() => setShowCodeDrawer((v) => !v)}
                aria-expanded={showCodeDrawer}
                className={`ink-btn flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg border border-[#1D1B18] dark:border-[#4A453D] whitespace-nowrap cursor-pointer ${
                  showCodeDrawer
                    ? 'bg-[#C5E6A6] text-[#1D1B18]'
                    : 'bg-[#FCF9F4] dark:bg-[#24221E] text-[#1D1B18] dark:text-[#F2ECE4]'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>{showCodeDrawer ? 'Hide YAML & CLI' : 'YAML & CLI'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onReplay}
              className="ink-btn flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg border border-[#1D1B18] dark:border-[#4A453D] bg-[#FCF9F4] dark:bg-[#24221E] text-[#1D1B18] dark:text-[#F2ECE4] whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Replay</span>
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              className="ink-btn flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg border border-[#1D1B18] dark:border-[#4A453D] bg-[#FCF9F4] dark:bg-[#24221E] text-[#1D1B18] dark:text-[#F2ECE4] whitespace-nowrap cursor-pointer"
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{paused ? 'Resume' : 'Pause'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Isometric SVG Architectural Stage */}
      <div className="relative w-full aspect-[16/9] min-h-[320px] max-h-[430px] flex items-center justify-center p-2">
        <svg
          viewBox="0 0 800 440"
          role="img"
          aria-label={`Interactive Kubernetes architecture diagram for ${step.title}`}
          className="w-full h-full select-none"
        >
          {/* Edges rendered underneath isometric blocks */}
          {step.edges.map((edge) => (
            <DiagramPath
              key={`${edge.id}-${animSeed}`}
              edge={edge}
              nodes={step.nodes}
              paused={paused}
              animSeed={animSeed}
            />
          ))}

          {/* Isometric architectural blocks */}
          {step.nodes.map((node) => (
            <IsometricBlock key={node.id} node={node} />
          ))}
        </svg>
      </div>

      {/* Optional expandable YAML & kubectl manifest drawer */}
      {showCodeDrawer && hasCode && (
        <div className="border-t border-[#DDD2C4] dark:border-[#2E2B26] bg-[#1E1D1A] text-[#F2ECE4] p-4 space-y-3">
          {step.command && (
            <div>
              <div className="flex items-center justify-between text-[11px] font-mono text-[#A39A8E] mb-1.5">
                <span>Command</span>
                <button
                  type="button"
                  onClick={() => handleCopy(step.command!, 'cmd')}
                  className="flex items-center gap-1 text-[#C5E6A6] hover:underline cursor-pointer"
                >
                  {copiedKey === 'cmd' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'cmd' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="p-2.5 rounded-lg bg-[#141311] border border-[#322F2A] text-xs font-mono text-[#C5E6A6] overflow-x-auto">
                $ {step.command}
              </pre>
            </div>
          )}

          {step.yaml && (
            <div>
              <div className="flex items-center justify-between text-[11px] font-mono text-[#A39A8E] mb-1.5">
                <span>Kubernetes Manifest (YAML)</span>
                <button
                  type="button"
                  onClick={() => handleCopy(step.yaml!, 'yaml')}
                  className="flex items-center gap-1 text-[#C5E6A6] hover:underline cursor-pointer"
                >
                  {copiedKey === 'yaml' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'yaml' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="p-3 rounded-lg bg-[#141311] border border-[#322F2A] text-xs font-mono text-[#EFE9DF] overflow-x-auto leading-relaxed">
                {step.yaml}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
