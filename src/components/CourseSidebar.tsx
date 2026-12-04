import { useState } from 'react';
import { BookOpen, Check, ChevronDown, ChevronRight, Moon, Sun, X } from 'lucide-react';
import type { AppTab, CourseModule } from '../types/k8s';
import { getModuleCompletion } from '../engine/k8sSimulator';

interface CourseSidebarProps {
  modules: CourseModule[];
  activeLessonId: string;
  completedLessons: string[];
  totalLessons: number;
  darkMode: boolean;
  onSelectLesson: (lessonId: string) => void;
  onToggleDarkMode: () => void;
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function CourseSidebar({
  modules,
  activeLessonId,
  completedLessons,
  totalLessons,
  darkMode,
  onSelectLesson,
  onToggleDarkMode,
  activeTab,
  onTabChange,
  mobileOpen,
  onCloseMobile,
}: CourseSidebarProps) {
  const activeModuleId =
    modules.find((m) => m.lessons.some((l) => l.id === activeLessonId))?.id ?? modules[0]?.id;

  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    modules.forEach((m, idx) => {
      initial[m.id] = idx < 3 || m.id === activeModuleId;
    });
    return initial;
  });

  const [showProgressDetails, setShowProgressDetails] = useState(false);

  const toggleModule = (id: string) => {
    setExpandedModules((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const progressPct = totalLessons > 0 ? Math.round((completedLessons.length / totalLessons) * 100) : 0;

  const sidebarContent = (
    <aside
      aria-label="Course curriculum"
      className="h-full flex flex-col bg-[#F4EBE0] dark:bg-[#141311] border-r border-[#DDD2C4] dark:border-[#2E2B26]"
    >
      {/* Mobile-only top mode links */}
      <div className="md:hidden px-4 pt-3 pb-2 border-b border-[#DDD2C4] dark:border-[#2E2B26] flex items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(['learn', 'practice', 'lab', 'cheatsheets', 'roadmap'] as AppTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                onTabChange(tab);
                onCloseMobile();
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                activeTab === tab
                  ? 'bg-[#C5E6A6] text-[#1D1B18] border border-[#1D1B18]'
                  : 'text-[#665F55] dark:text-[#A39A8E]'
              }`}
            >
              {tab === 'lab' ? 'Cluster Lab' : tab}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="p-1.5 text-[#665F55] dark:text-[#A39A8E]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Course header */}
      <div className="px-4 py-3.5 flex items-center justify-between border-b border-[#E5DACB] dark:border-[#262420]">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#1D1B18] dark:text-[#F2ECE4]">
          <BookOpen className="w-4 h-4 text-[#4F772D] dark:text-[#C5E6A6]" />
          <span>Course</span>
        </div>
        <span className="text-xs font-mono tabular-nums text-[#665F55] dark:text-[#A39A8E]">
          {totalLessons} lessons
        </span>
      </div>

      {/* Collapsible modules list */}
      <nav aria-label="Course chapters" className="flex-1 overflow-y-auto thin-scroll px-2.5 py-2.5 space-y-1">
        {modules.map((mod) => {
          const isOpen = Boolean(expandedModules[mod.id]);
          const { done, total } = getModuleCompletion(mod, completedLessons);
          return (
            <div key={mod.id} className="select-none">
              <button
                type="button"
                onClick={() => toggleModule(mod.id)}
                aria-expanded={isOpen}
                className="w-full flex items-center justify-between gap-2 px-2 py-2 rounded-lg text-left text-xs font-semibold text-[#1D1B18] dark:text-[#ECE5DC] hover:bg-[#EAE0D3] dark:hover:bg-[#1F1E1B] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  {isOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 shrink-0 text-[#665F55] dark:text-[#A39A8E]" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 shrink-0 text-[#665F55] dark:text-[#A39A8E]" />
                  )}
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-[2px] shrink-0"
                    style={{ backgroundColor: mod.accentColor }}
                  />
                  <span className="truncate">
                    {mod.number}. {mod.title}
                  </span>
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[#665F55] dark:text-[#A39A8E] shrink-0">
                  {done}/{total}
                </span>
              </button>

              {isOpen && (
                <ul className="mt-0.5 ml-3 pl-2.5 border-l border-[#DDD2C4] dark:border-[#2E2B26] space-y-0.5 pb-1.5">
                  {mod.lessons.map((lesson) => {
                    const isActive = activeTab === 'learn' && lesson.id === activeLessonId;
                    const isDone = completedLessons.includes(lesson.id);
                    return (
                      <li key={lesson.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectLesson(lesson.id);
                            onCloseMobile();
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-[12.5px] transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#C5E6A6] dark:bg-[#314424] text-[#1D1B18] dark:text-[#F2ECE4] font-semibold border border-[#1D1B18] dark:border-[#6B9B46]'
                              : 'text-[#443F38] dark:text-[#BDB4A7] hover:bg-[#EAE0D3]/80 dark:hover:bg-[#1F1E1B]'
                          }`}
                        >
                          <span className="truncate">{lesson.title}</span>
                          {isDone && (
                            <Check
                              aria-label="Completed"
                              className="w-3.5 h-3.5 shrink-0 text-[#2E5E1D] dark:text-[#C5E6A6]"
                            />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Progress & Theme Switch */}
      <div className="p-3 border-t border-[#DDD2C4] dark:border-[#2E2B26] space-y-2.5 bg-[#EFE4D6] dark:bg-[#171613]">
        <button
          type="button"
          onClick={() => setShowProgressDetails((v) => !v)}
          aria-expanded={showProgressDetails}
          className="w-full p-2.5 rounded-lg border border-[#DDD2C4] dark:border-[#2E2B26] bg-[#FCF9F4] dark:bg-[#1E1D1A] text-left cursor-pointer hover:border-[#B8AA98] transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#1D1B18] dark:text-[#F2ECE4]">
            <span>Progress</span>
            <span className="font-mono tabular-nums">
              {completedLessons.length} / {totalLessons}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[#EAE0D3] dark:bg-[#2C2A25] overflow-hidden">
            <div
              className="h-full bg-[#4F772D] dark:bg-[#A5D47A] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </button>

        {showProgressDetails && (
          <ul className="max-h-40 overflow-y-auto thin-scroll px-1 space-y-1 text-[11px] text-[#5C554C] dark:text-[#A39A8E]">
            {modules.map((m) => {
              const { done, total } = getModuleCompletion(m, completedLessons);
              return (
                <li key={m.id} className="flex items-center justify-between">
                  <span className="truncate pr-2">{m.title}</span>
                  <span className="font-mono tabular-nums">
                    {done}/{total}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border border-[#DDD2C4] dark:border-[#2E2B26] bg-[#FCF9F4] dark:bg-[#1E1D1A] text-[#1D1B18] dark:text-[#F2ECE4] hover:bg-[#F4EBE0] dark:hover:bg-[#262420] transition-colors cursor-pointer"
        >
          <span>{darkMode ? 'Light Paper Theme' : 'Dark Ink Theme'}</span>
          {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop fixed-width left sidebar */}
      <div className="hidden lg:block w-[264px] shrink-0 h-[calc(100vh-3.5rem)] sticky top-14">
        {sidebarContent}
      </div>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-[290px] max-w-[85vw] h-full shadow-2xl">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Close course navigation backdrop"
            onClick={onCloseMobile}
            className="flex-1 bg-black/45"
          />
        </div>
      )}
    </>
  );
}
