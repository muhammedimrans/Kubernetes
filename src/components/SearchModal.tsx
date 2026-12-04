import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import type { CourseModule } from '../types/k8s';
import { searchLessons } from '../engine/k8sSimulator';
import { PRACTICE_CHALLENGES } from '../data/labsAndCheatsheets';

interface SearchModalProps {
  open: boolean;
  modules: CourseModule[];
  onClose: () => void;
  onSelectLesson: (lessonId: string) => void;
  onOpenPractice: () => void;
}

export function SearchModal({
  open,
  modules,
  onClose,
  onSelectLesson,
  onOpenPractice,
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const matchedLessons = searchLessons(modules, query);
  const q = query.trim().toLowerCase();
  const matchedLabs = PRACTICE_CHALLENGES.filter(
    (l) => !q || l.title.toLowerCase().includes(q) || l.domain.toLowerCase().includes(q)
  ).slice(0, 4);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search Kubernetes course"
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl border border-[#1D1B18] dark:border-[#4A453D] bg-[#FCF9F4] dark:bg-[#1C1B18] shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-[#DDD2C4] dark:border-[#2E2B26] flex items-center gap-3">
          <Search className="w-4 h-4 text-[#665F55] dark:text-[#A39A8E]" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lessons, Istio, etcd, RBAC, NetworkPolicy, kubectl..."
            className="flex-1 bg-transparent text-sm text-[#1D1B18] dark:text-[#F2ECE4] placeholder:text-[#7D7468] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1 rounded-md text-[#665F55] dark:text-[#A39A8E] hover:bg-[#EFE5D8] dark:hover:bg-[#262420] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto thin-scroll p-3 space-y-4">
          <div className="space-y-1">
            <div className="px-2 text-[11px] font-mono text-[#665F55] dark:text-[#A39A8E]">
              Interactive Lessons ({matchedLessons.length})
            </div>
            {matchedLessons.length === 0 ? (
              <div className="px-2 py-3 text-xs text-[#665F55] dark:text-[#A39A8E]">
                No matching lessons found.
              </div>
            ) : (
              matchedLessons.map((lesson) => (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => {
                    onSelectLesson(lesson.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-[#EFE5D8] dark:hover:bg-[#262420] transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#1D1B18] dark:text-[#F2ECE4] truncate">
                      {lesson.title}
                    </div>
                    <div className="text-[11px] text-[#665F55] dark:text-[#A39A8E] truncate">
                      {lesson.level} · {lesson.ckaDomain} · {lesson.steps.length} steps
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[#665F55] dark:text-[#A39A8E]" />
                </button>
              ))
            )}
          </div>

          {matchedLabs.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-[#EFE5D8] dark:border-[#262420]">
              <div className="px-2 text-[11px] font-mono text-[#665F55] dark:text-[#A39A8E]">
                Hands-On Practice Labs
              </div>
              {matchedLabs.map((lab) => (
                <button
                  key={lab.id}
                  type="button"
                  onClick={() => {
                    onOpenPractice();
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left hover:bg-[#EFE5D8] dark:hover:bg-[#262420] transition-colors cursor-pointer"
                >
                  <div className="text-xs font-medium text-[#1D1B18] dark:text-[#F2ECE4] truncate">
                    Lab {lab.number}: {lab.title}
                  </div>
                  <span className="text-[11px] font-mono text-[#4F772D] dark:text-[#C5E6A6]">
                    Practice
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
