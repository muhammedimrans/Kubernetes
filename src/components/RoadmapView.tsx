import { ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import type { CourseModule } from '../types/k8s';
import { getModuleCompletion } from '../engine/k8sSimulator';

interface RoadmapViewProps {
  modules: CourseModule[];
  completedLessons: string[];
  onSelectLesson: (lessonId: string) => void;
}

const STAGES = [
  {
    level: 'Beginner' as const,
    heading: 'Stage 1. Foundations, Docker & Core Architecture',
    desc: 'Build a rock-solid mental model of containers, Pods, YAML anatomy, the Control Plane, etcd Raft consensus, and worker nodes.',
  },
  {
    level: 'Intermediate' as const,
    heading: 'Stage 2. Production Workloads, Networking, Storage & Packaging',
    desc: 'Scale stateless and stateful workloads, wire CNI + CoreDNS + Services + NetworkPolicies, persist CSI storage, and ship with Helm.',
  },
  {
    level: 'Advanced' as const,
    heading: 'Stage 3. Istio Service Mesh, Zero-Trust RBAC & CKA Operations',
    desc: 'Master Gateway API, Istio Envoy canary routing & STRICT mTLS, Pod hardening, etcd backup/restore, kubeadm upgrades, and troubleshooting.',
  },
];

export function RoadmapView({ modules, completedLessons, onSelectLesson }: RoadmapViewProps) {
  return (
    <div className="flex-1 min-w-0 p-4 lg:p-6">
      <div className="max-w-[1260px] mx-auto space-y-8">
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-[#665F55] dark:text-[#A39A8E]">
            Complete Curriculum Sitemap · Beginner to CKA &amp; Service Mesh
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#1D1B18] dark:text-[#F2ECE4]">
            Kubernetes Learning Roadmap
          </h1>
          <p className="text-sm text-[#5C554C] dark:text-[#B5ACA0] max-w-2xl">
            Follow the structured path from single Docker containers to multi-node HA clusters and Istio service mesh. Click any lesson to jump straight into its interactive isometric walkthrough.
          </p>
        </div>

        {STAGES.map((stage) => {
          const stageModules = modules.filter((m) => m.level === stage.level);
          return (
            <section key={stage.level} className="space-y-4">
              <div className="pb-2 border-b border-[#DDD2C4] dark:border-[#2E2B26]">
                <h2 className="text-lg font-bold text-[#1D1B18] dark:text-[#F2ECE4]">
                  {stage.heading}
                </h2>
                <p className="text-xs text-[#5C554C] dark:text-[#A39A8E] mt-0.5">{stage.desc}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {stageModules.map((mod) => {
                  const { done, total } = getModuleCompletion(mod, completedLessons);
                  return (
                    <article
                      key={mod.id}
                      className="rounded-2xl border border-[#DDD2C4] dark:border-[#2E2B26] bg-[#FCF9F4] dark:bg-[#1C1B18] p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="flex items-center gap-2 font-semibold text-[#1D1B18] dark:text-[#F2ECE4]">
                            <span
                              aria-hidden="true"
                              className="w-2.5 h-2.5 rounded-[2px]"
                              style={{ backgroundColor: mod.accentColor }}
                            />
                            <span>Module {mod.number}</span>
                          </span>
                          <span className="tabular-nums text-[#665F55] dark:text-[#A39A8E]">
                            {done} / {total} done
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-[#1D1B18] dark:text-[#F2ECE4]">
                          {mod.title}
                        </h3>
                        <p className="text-xs leading-relaxed text-[#5C554C] dark:text-[#B5ACA0]">
                          {mod.summary}
                        </p>
                      </div>

                      <ul className="space-y-1.5 pt-2 border-t border-[#EFE5D8] dark:border-[#262420]">
                        {mod.lessons.map((lesson) => {
                          const isDone = completedLessons.includes(lesson.id);
                          return (
                            <li key={lesson.id}>
                              <button
                                type="button"
                                onClick={() => onSelectLesson(lesson.id)}
                                className="w-full flex items-center justify-between gap-2 py-1.5 px-2 rounded-lg text-left text-xs text-[#3B3630] dark:text-[#D1C9BE] hover:bg-[#EFE5D8] dark:hover:bg-[#262420] transition-colors cursor-pointer group"
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  {isDone ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#4F772D] dark:text-[#C5E6A6]" />
                                  ) : (
                                    <Circle className="w-3.5 h-3.5 shrink-0 text-[#B8AA98] dark:text-[#57524A]" />
                                  )}
                                  <span className="truncate font-medium">{lesson.title}</span>
                                </span>
                                <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-[#4F772D] dark:text-[#C5E6A6]" />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
