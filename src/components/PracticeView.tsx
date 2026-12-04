import { useState, useRef, useEffect } from 'react';
import { CheckCircle2, FileCode2, HelpCircle, Play, RotateCcw, Terminal } from 'lucide-react';
import { PRACTICE_CHALLENGES } from '../data/labsAndCheatsheets';
import { applyYamlManifest, executeKubectlCommand } from '../engine/k8sSimulator';
import type { PracticeChallenge, SimClusterState } from '../types/k8s';

interface PracticeViewProps {
  solvedLabs: string[];
  onSolveLab: (labId: string) => void;
}

interface TerminalLine {
  id: number;
  kind: 'cmd' | 'out' | 'err' | 'sys';
  text: string;
}

export function PracticeView({ solvedLabs, onSolveLab }: PracticeViewProps) {
  const [selectedId, setSelectedId] = useState<string>(PRACTICE_CHALLENGES[0].id);
  const challenge: PracticeChallenge =
    PRACTICE_CHALLENGES.find((c) => c.id === selectedId) ?? PRACTICE_CHALLENGES[0];

  const [cluster, setCluster] = useState<SimClusterState>(() => challenge.initialState());
  const [commandInput, setCommandInput] = useState('');
  const [yamlDraft, setYamlDraft] = useState(challenge.starterYaml ?? '');
  const [showHint, setShowHint] = useState(false);
  const [lines, setLines] = useState<TerminalLine[]>([
    {
      id: 1,
      kind: 'sys',
      text: 'Connected to simulated Kubernetes v1.32 cluster (context: cka-lab). Type "help" or run kubectl commands.',
    },
  ]);

  const terminalEndRef = useRef<HTMLDivElement | null>(null);
  const lineIdRef = useRef(2);

  const selectChallenge = (next: PracticeChallenge) => {
    setSelectedId(next.id);
    setCluster(next.initialState());
    setYamlDraft(next.starterYaml ?? '');
    setCommandInput('');
    setShowHint(false);
    setLines([
      {
        id: lineIdRef.current++,
        kind: 'sys',
        text: `Loaded Lab ${next.number}: ${next.title}. Cluster reset to initial state.`,
      },
    ]);
  };

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [lines]);

  const verification = challenge.verify(cluster);

  useEffect(() => {
    if (verification.passed && !solvedLabs.includes(challenge.id)) {
      onSolveLab(challenge.id);
    }
  }, [verification.passed, challenge.id, solvedLabs, onSolveLab]);

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const res = executeKubectlCommand(cluster, trimmed);
    setCluster(res.nextState);
    setLines((prev) => [
      ...prev,
      { id: lineIdRef.current++, kind: 'cmd', text: `$ ${trimmed}` },
      ...(res.output
        ? [{ id: lineIdRef.current++, kind: res.isError ? 'err' : 'out', text: res.output } as TerminalLine]
        : []),
    ]);
    setCommandInput('');
  };

  const handleApplyYaml = () => {
    const res = applyYamlManifest(cluster, yamlDraft);
    setCluster(res.nextState);
    setLines((prev) => [
      ...prev,
      { id: lineIdRef.current++, kind: 'cmd', text: '$ kubectl apply -f manifest.yaml' },
      { id: lineIdRef.current++, kind: res.isError ? 'err' : 'out', text: res.output },
    ]);
  };

  const handleReset = () => {
    selectChallenge(challenge);
  };

  return (
    <div className="flex-1 min-w-0 p-4 lg:p-6">
      <div className="max-w-[1380px] mx-auto space-y-5">
        {/* Page Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono text-[#665F55] dark:text-[#A39A8E]">
              Interactive kubectl Sandbox · {solvedLabs.length} / {PRACTICE_CHALLENGES.length} labs solved
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#1D1B18] dark:text-[#F2ECE4]">
              Hands-On CKA &amp; Istio Practice Labs
            </h1>
            <p className="text-sm text-[#5C554C] dark:text-[#B5ACA0]">
              Execute real kubectl, etcdctl, helm, and istioctl commands or apply YAML manifests against a live cluster state machine.
            </p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="ink-btn flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#1D1B18] dark:border-[#4A453D] bg-[#FCF9F4] dark:bg-[#1E1D1A] text-xs font-semibold text-[#1D1B18] dark:text-[#F2ECE4] cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Lab Cluster</span>
          </button>
        </div>

        {/* 3-Zone Lab Workbench */}
        <div className="grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)] gap-5 items-start">
          {/* Challenge List */}
          <aside className="rounded-2xl border border-[#DDD2C4] dark:border-[#2E2B26] bg-[#FCF9F4] dark:bg-[#1C1B18] p-3 space-y-1.5">
            <div className="px-2 py-1.5 text-xs font-semibold text-[#665F55] dark:text-[#A39A8E]">
              Select a Challenge
            </div>
            {PRACTICE_CHALLENGES.map((item) => {
              const isSelected = item.id === challenge.id;
              const isSolved = solvedLabs.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectChallenge(item)}
                  className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#C5E6A6] dark:bg-[#2F4322] border-[#1D1B18] dark:border-[#6B9B46] text-[#1D1B18] dark:text-[#F2ECE4]'
                      : 'bg-transparent border-transparent hover:bg-[#EFE5D8] dark:hover:bg-[#24221E] text-[#3B3630] dark:text-[#D1C9BE]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span>
                      {item.number} · {item.level}
                    </span>
                    {isSolved && (
                      <CheckCircle2
                        aria-label="Solved"
                        className="w-3.5 h-3.5 text-[#2E5E1D] dark:text-[#C5E6A6]"
                      />
                    )}
                  </div>
                  <div className="text-xs font-semibold mt-0.5 leading-snug">{item.title}</div>
                  <div className="text-[11px] text-[#665F55] dark:text-[#9C9386] mt-0.5">
                    {item.domain}
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Active Challenge Stage */}
          <div className="min-w-0 space-y-5">
            {/* Task Prompt & Verification Status */}
            <div className="rounded-2xl border border-[#DDD2C4] dark:border-[#2E2B26] bg-[#FCF9F4] dark:bg-[#1C1B18] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-mono text-[#665F55] dark:text-[#A39A8E]">
                    Lab {challenge.number} · {challenge.domain} · {challenge.level}
                  </div>
                  <h2 className="text-xl font-bold text-[#1D1B18] dark:text-[#F2ECE4]">
                    {challenge.title}
                  </h2>
                </div>
                <div
                  role="status"
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold font-mono ${
                    verification.passed
                      ? 'bg-[#E9F5DB] dark:bg-[#25361B] border-[#4F772D] text-[#2E5E1D] dark:text-[#C5E6A6]'
                      : 'bg-[#FAF6F0] dark:bg-[#22201C] border-[#DDD2C4] dark:border-[#3A3630] text-[#5C554C] dark:text-[#B5ACA0]'
                  }`}
                >
                  {verification.passed ? 'Status: Solved' : 'Status: In Progress'}
                </div>
              </div>

              <p className="text-sm text-[#3B3630] dark:text-[#D1C9BE] leading-relaxed">
                {challenge.prompt}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="text-xs font-mono text-[#5C554C] dark:text-[#A39A8E]">
                  {verification.message}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DDD2C4] dark:border-[#3A3630] text-xs font-medium text-[#1D1B18] dark:text-[#F2ECE4] hover:bg-[#EFE5D8] dark:hover:bg-[#262420] cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>{showHint ? 'Hide Hint' : 'Show Hint'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runCommand(challenge.solutionCommand)}
                    className="px-3 py-1.5 rounded-lg border border-[#DDD2C4] dark:border-[#3A3630] text-xs font-mono text-[#4F772D] dark:text-[#C5E6A6] hover:bg-[#EFE5D8] dark:hover:bg-[#262420] cursor-pointer"
                  >
                    Run Suggested Command
                  </button>
                </div>
              </div>

              {showHint && (
                <div className="p-3 rounded-xl border border-[#D4C7E8] dark:border-[#3A3248] bg-[#F1ECF8] dark:bg-[#231F2C] text-xs text-[#2F2A3A] dark:text-[#DDD6FE] font-mono">
                  Hint: {challenge.hint}
                </div>
              )}
            </div>

            {/* Terminal + YAML Manifest Side-by-Side */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              {/* Interactive kubectl Terminal */}
              <div className="rounded-2xl border border-[#1D1B18] dark:border-[#36322C] bg-[#161513] text-[#F2ECE4] flex flex-col overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[#2B2925] flex items-center justify-between text-xs font-mono text-[#A39A8E]">
                  <span className="flex items-center gap-2">
                    <Terminal className="w-3.5 h-3.5 text-[#C5E6A6]" />
                    <span>controlplane ~ kubectl terminal</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => runCommand('kubectl get pods')}
                    className="text-[11px] text-[#C5E6A6] hover:underline cursor-pointer"
                  >
                    kubectl get pods
                  </button>
                </div>

                <div
                  data-testid="kubectl-terminal-output"
                  className="p-4 h-[290px] overflow-y-auto thin-scroll font-mono text-xs space-y-2 leading-relaxed"
                >
                  {lines.map((line) => (
                    <pre
                      key={line.id}
                      className={`whitespace-pre-wrap break-words ${
                        line.kind === 'cmd'
                          ? 'text-[#C5E6A6] font-semibold'
                          : line.kind === 'err'
                          ? 'text-[#FCA5A5]'
                          : line.kind === 'sys'
                          ? 'text-[#A39A8E]'
                          : 'text-[#EFE9DF]'
                      }`}
                    >
                      {line.text}
                    </pre>
                  ))}
                  <div ref={terminalEndRef} />
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runCommand(commandInput);
                  }}
                  className="p-3 border-t border-[#2B2925] bg-[#1D1B18] flex items-center gap-2"
                >
                  <label htmlFor="kubectl-input" className="text-xs font-mono text-[#C5E6A6] shrink-0">
                    $
                  </label>
                  <input
                    id="kubectl-input"
                    type="text"
                    value={commandInput}
                    onChange={(e) => setCommandInput(e.target.value)}
                    placeholder="Type kubectl get pods, kubectl scale..., or help"
                    className="flex-1 bg-transparent text-xs font-mono text-[#F2ECE4] placeholder:text-[#787066] focus:outline-none"
                    autoComplete="off"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-md bg-[#C5E6A6] text-[#1D1B18] text-xs font-bold hover:bg-[#B5DC90] transition-colors cursor-pointer"
                  >
                    Run
                  </button>
                </form>
              </div>

              {/* Declarative YAML Manifest Editor */}
              <div className="rounded-2xl border border-[#DDD2C4] dark:border-[#2E2B26] bg-[#FCF9F4] dark:bg-[#1C1B18] flex flex-col overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[#E5DACB] dark:border-[#2B2823] flex items-center justify-between gap-2 text-xs">
                  <label
                    htmlFor="yaml-editor"
                    className="flex items-center gap-2 font-semibold text-[#1D1B18] dark:text-[#F2ECE4] truncate"
                  >
                    <FileCode2 className="w-3.5 h-3.5 shrink-0 text-[#4F772D] dark:text-[#C5E6A6]" />
                    <span className="truncate">manifest.yaml</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleApplyYaml}
                    className="ink-btn flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#1D1B18] bg-[#C5E6A6] text-xs font-bold text-[#1D1B18] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3 h-3 shrink-0" />
                    <span>Apply YAML</span>
                  </button>
                </div>

                <textarea
                  id="yaml-editor"
                  value={yamlDraft}
                  onChange={(e) => setYamlDraft(e.target.value)}
                  placeholder={`apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: my-app`}
                  spellCheck={false}
                  className="flex-1 min-h-[290px] p-4 font-mono text-xs leading-relaxed bg-[#FAF6F0] dark:bg-[#161513] text-[#1D1B18] dark:text-[#EFE9DF] focus:outline-none resize-none"
                />
              </div>
            </div>

            {/* Live Simulated Cluster Resource Table */}
            <div className="rounded-2xl border border-[#DDD2C4] dark:border-[#2E2B26] bg-[#FCF9F4] dark:bg-[#1C1B18] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#1D1B18] dark:text-[#F2ECE4]">
                  Live Simulated Cluster State
                </h3>
                <div className="text-xs font-mono tabular-nums text-[#665F55] dark:text-[#A39A8E]">
                  {cluster.nodes.length} Nodes · {cluster.pods.length} Pods · {cluster.services.length} Services · {cluster.pvcs.length} PVCs · {cluster.virtualServices.length} Istio VS
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="border-b border-[#E5DACB] dark:border-[#2E2B26] text-[#665F55] dark:text-[#A39A8E]">
                      <th className="py-2 pr-4 font-medium">Pod Name</th>
                      <th className="py-2 pr-4 font-medium">Status</th>
                      <th className="py-2 pr-4 font-medium">Image</th>
                      <th className="py-2 pr-4 font-medium">Node</th>
                      <th className="py-2 font-medium text-right">Restarts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE5D8] dark:divide-[#262420]">
                    {cluster.pods.map((p) => (
                      <tr key={p.name} className="text-[#1D1B18] dark:text-[#E8E1D8]">
                        <td className="py-2 pr-4 font-medium">{p.name}</td>
                        <td
                          className={`py-2 pr-4 font-semibold ${
                            p.status === 'Running'
                              ? 'text-[#365314] dark:text-[#C5E6A6]'
                              : p.status === 'CrashLoopBackOff'
                              ? 'text-[#DC2626] dark:text-[#F87171]'
                              : 'text-[#B45309] dark:text-[#FBBF24]'
                          }`}
                        >
                          {p.status}
                        </td>
                        <td className="py-2 pr-4 text-[#5C554C] dark:text-[#A39A8E]">{p.image}</td>
                        <td className="py-2 pr-4">{p.node}</td>
                        <td className="py-2 text-right tabular-nums">{p.restarts}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
