import { useCallback, useEffect, useMemo, useState } from 'react';
import { COURSE_MODULES, TOTAL_LESSONS } from './data/curriculum';
import { flattenLessons } from './engine/k8sSimulator';
import type { AppTab } from './types/k8s';
import { TopNav } from './components/TopNav';
import { CourseSidebar } from './components/CourseSidebar';
import { LessonView } from './components/LessonView';
import { PracticeView } from './components/PracticeView';
import { ClusterLabView } from './components/ClusterLabView';
import { CheatsheetsView } from './components/CheatsheetsView';
import { RoadmapView } from './components/RoadmapView';
import { SearchModal } from './components/SearchModal';

const STORAGE_LESSONS = 'kubescale_completed_lessons_v1';
const STORAGE_LABS = 'kubescale_solved_labs_v1';
const STORAGE_THEME = 'kubescale_theme_v1';

function readStoredArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const allLessons = useMemo(() => flattenLessons(COURSE_MODULES), []);

  const [activeTab, setActiveTab] = useState<AppTab>('learn');
  const [activeLessonId, setActiveLessonId] = useState<string>(allLessons[0]?.id ?? 'docker-to-k8s');
  const [completedLessons, setCompletedLessons] = useState<string[]>(() =>
    readStoredArray(STORAGE_LESSONS)
  );
  const [solvedLabs, setSolvedLabs] = useState<string[]>(() => readStoredArray(STORAGE_LABS));
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME) === 'dark';
    } catch {
      return false;
    }
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage quota errors
    }
  }, [darkMode]);

  // Global Ctrl+K / Cmd+K search modal shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleCompleteLesson = useCallback((lessonId: string) => {
    setCompletedLessons((prev) => {
      if (prev.includes(lessonId)) return prev;
      const next = [...prev, lessonId];
      try {
        localStorage.setItem(STORAGE_LESSONS, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleSolveLab = useCallback((labId: string) => {
    setSolvedLabs((prev) => {
      if (prev.includes(labId)) return prev;
      const next = [...prev, labId];
      try {
        localStorage.setItem(STORAGE_LABS, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleSelectLesson = useCallback((lessonId: string) => {
    setActiveLessonId(lessonId);
    setActiveTab('learn');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const currentLessonIndex = Math.max(
    0,
    allLessons.findIndex((l) => l.id === activeLessonId)
  );
  const currentLesson = allLessons[currentLessonIndex] ?? allLessons[0];
  const currentModule =
    COURSE_MODULES.find((m) => m.id === currentLesson.moduleId) ?? COURSE_MODULES[0];
  const lessonIndexInModule = Math.max(
    0,
    currentModule.lessons.findIndex((l) => l.id === currentLesson.id)
  );
  const hasNextLesson = currentLessonIndex < allLessons.length - 1;

  const handleGoNextLesson = useCallback(() => {
    if (hasNextLesson) {
      handleSelectLesson(allLessons[currentLessonIndex + 1].id);
    }
  }, [hasNextLesson, allLessons, currentLessonIndex, handleSelectLesson]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F4EBE0] dark:bg-[#141311] text-[#1D1B18] dark:text-[#F2ECE4]">
      <TopNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
      />

      <div className="flex-1 flex max-w-[1600px] w-full mx-auto">
        <CourseSidebar
          modules={COURSE_MODULES}
          activeLessonId={activeLessonId}
          completedLessons={completedLessons}
          totalLessons={TOTAL_LESSONS}
          darkMode={darkMode}
          onSelectLesson={handleSelectLesson}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <main className="flex-1 min-w-0 flex flex-col">
          {activeTab === 'learn' && (
            <LessonView
              module={currentModule}
              lesson={currentLesson}
              lessonIndexInModule={lessonIndexInModule}
              isCompleted={completedLessons.includes(currentLesson.id)}
              onCompleteLesson={handleCompleteLesson}
              onGoNextLesson={handleGoNextLesson}
              hasNextLesson={hasNextLesson}
              onOpenPractice={() => setActiveTab('practice')}
            />
          )}

          {activeTab === 'practice' && (
            <PracticeView solvedLabs={solvedLabs} onSolveLab={handleSolveLab} />
          )}

          {activeTab === 'lab' && <ClusterLabView />}

          {activeTab === 'cheatsheets' && <CheatsheetsView />}

          {activeTab === 'roadmap' && (
            <RoadmapView
              modules={COURSE_MODULES}
              completedLessons={completedLessons}
              onSelectLesson={handleSelectLesson}
            />
          )}
        </main>
      </div>

      <SearchModal
        open={searchOpen}
        modules={COURSE_MODULES}
        onClose={() => setSearchOpen(false)}
        onSelectLesson={handleSelectLesson}
        onOpenPractice={() => setActiveTab('practice')}
      />
    </div>
  );
}
