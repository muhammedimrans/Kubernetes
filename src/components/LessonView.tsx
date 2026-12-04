import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckSquare, Lightbulb, Square, Terminal } from 'lucide-react';
import type { CourseModule, Lesson } from '../types/k8s';
import { IsometricDiagram } from './IsometricDiagram';

interface LessonViewProps {
  module: CourseModule;
  lesson: Lesson;
  lessonIndexInModule: number;
  isCompleted: boolean;
  onCompleteLesson: (lessonId: string) => void;
  onGoNextLesson: () => void;
  hasNextLesson: boolean;
  onOpenPractice: () => void;
}

export function LessonView({
  module,
  lesson,
  lessonIndexInModule,
  isCompleted,
  onCompleteLesson,
  onGoNextLesson,
  hasNextLesson,
  onOpenPractice,
}: LessonViewProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [animSeed, setAnimSeed] = useState(1);

  // Reset step to 0 when switching lessons
  useEffect(() => {
    setStepIdx(0);
    setPaused(false);
    setAnimSeed((s) => s + 1);
  }, [lesson.id]);

  const currentStep = lesson.steps[stepIdx] ?? lesson.steps[0];
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === lesson.steps.length - 1;
  const nextStep = !isLast ? lesson.steps[stepIdx + 1] : null;

  // Mark lesson complete automatically when learner reaches final step
  useEffect(() => {
    if (isLast && !isCompleted) {
      onCompleteLesson(lesson.id);
    }
  }, [isLast, isCompleted, lesson.id, onCompleteLesson]);

  // Keyboard shortcuts: Left/Right arrows, R replay, Space pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'ArrowRight' && stepIdx < lesson.steps.length - 1) {
        e.preventDefault();
        setStepIdx((i) => i + 1);
      } else if (e.key === 'ArrowLeft' && stepIdx > 0) {
        e.preventDefault();
        setStepIdx((i) => i - 1);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        setPaused(false);
        setAnimSeed((s) => s + 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stepIdx, lesson.steps.length]);

  const completedObjectivesCount = Math.min(
    lesson.objectives.length,
    Math.ceil(((stepIdx + 1) / lesson.steps.length) * lesson.objectives.length)
  );

  return (
    <div className="flex-1 min-w-0 p-4 lg:p-6">
      <div className="max-w-[1260px] mx-auto grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_355px] gap-5 items-start">
        {/* Center Interactive Lesson Stage */}
        <section className="min-w-0 rounded-2xl border border-[#DDD2C4] dark:border-[#2E2B26] bg-[#FCF9F4] dark:bg-[#1C1B18] p-5 lg:p-6 space-y-5">
          {/* Header with clean unboxed metadata (Zero-Pill discipline) */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#665F55] dark:text-[#A39A8E]">
              <span className="font-mono">
                {module.number}. {module.title} / Lesson {lessonIndexInModule + 1} of {module.lessons.length}
              </span>
              <div className="flex items-center gap-2 font-mono">
                <span>{lesson.durationMin} min</span>
                <span aria-hidden="true">·</span>
                <span>{lesson.level}</span>
                <span aria-hidden="true">·</span>
                <span>{lesson.steps.length} steps</span>
              </div>
            </div>

            <h1 className="text-2xl lg:text-[28px] font-bold tracking-tight text-[#1D1B18] dark:text-[#F2ECE4]">
              {lesson.title}
            </h1>
            <p className="text-sm text-[#5C554C] dark:text-[#B5ACA0] max-w-2xl leading-relaxed">
              {lesson.subtitle}
            </p>
          </div>

          {/* Animated Isometric Diagram */}
          <IsometricDiagram
            step={currentStep}
            paused={paused}
            animSeed={animSeed}
            onTogglePause={() => setPaused((p) => !p)}
            onReplay={() => {
              setPaused(false);
              setAnimSeed((s) => s + 1);
            }}
          />

          {/* Horizontal Interactive Step Stepper ("In this lesson") */}
          <div className="rounded-xl border border-[#E5DACB] dark:border-[#2B2823] bg-[#FAF6F0] dark:bg-[#171613] p-4">
            <div className="flex items-center justify-between text-xs mb-3">
              <span className="font-semibold text-[#1D1B18] dark:text-[#F2ECE4]">In this lesson</span>
              <span className="font-mono tabular-nums text-[#665F55] dark:text-[#A39A8E]">
                Step {stepIdx + 1} of {lesson.steps.length}
              </span>
            </div>

            <ol className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              {lesson.steps.map((s, i) => {
                const isCurrent = i === stepIdx;
                const isVisited = i < stepIdx;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => setStepIdx(i)}
                      aria-current={isCurrent ? 'step' : undefined}
                      className={`w-full flex flex-col items-center gap-1.5 px-2 py-2 rounded-lg text-center transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#E9F5DB] dark:bg-[#293A1E] text-[#1D1B18] dark:text-[#F2ECE4]'
                          : 'hover:bg-[#EFE5D8] dark:hover:bg-[#22201C] text-[#5C554C] dark:text-[#A39A8E]'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono font-bold border ${
                          isCurrent
                            ? 'bg-[#C5E6A6] text-[#1D1B18] border-[#1D1B18]'
                            : isVisited
                            ? 'bg-[#1D1B18] dark:bg-[#C5E6A6] text-[#FCF9F4] dark:text-[#1D1B18] border-transparent'
                            : 'bg-[#FCF9F4] dark:bg-[#1E1D1A] border-[#C5B9A9] dark:border-[#3E3A33]'
                        }`}
                      >
                        {i + 1}
                      </span>
                      <span className="text-[11.5px] font-medium leading-tight truncate max-w-full">
                        {s.shortTitle}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Right Concept & Explanation Deck */}
        <aside className="space-y-4">
          <div className="rounded-2xl border border-[#DDD2C4] dark:border-[#2E2B26] bg-[#FCF9F4] dark:bg-[#1C1B18] p-5 space-y-4">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="tabular-nums text-[#665F55] dark:text-[#A39A8E]">
                Step {stepIdx + 1} / {lesson.steps.length}
              </span>
              <span className="font-semibold text-[#4F772D] dark:text-[#C5E6A6]">
                {currentStep.category}
              </span>
            </div>

            <div className="space-y-3">
              <h2 className="text-xl font-bold leading-snug text-[#1D1B18] dark:text-[#F2ECE4]">
                {currentStep.title}
              </h2>

              <div className="space-y-2.5 text-[14px] leading-relaxed text-[#3B3630] dark:text-[#D1C9BE]">
                {currentStep.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
            </div>

            {/* Key Idea subtle callout (all-around hairline border, NO thick left accent bar) */}
            {currentStep.keyIdea && (
              <div className="p-3.5 rounded-xl border border-[#D4C7E8] dark:border-[#3A3248] bg-[#F1ECF8] dark:bg-[#231F2C] space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5B21B6] dark:text-[#C4B5FD]">
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>Key idea</span>
                </div>
                <p className="text-[13px] leading-relaxed text-[#2F2A3A] dark:text-[#DDD6FE]">
                  {currentStep.keyIdea}
                </p>
              </div>
            )}

            {/* What Changed state diff */}
            {currentStep.whatChanged && currentStep.whatChanged.length > 0 && (
              <div className="p-3.5 rounded-xl border border-[#DDD2C4] dark:border-[#2E2B26] bg-[#FAF6F0] dark:bg-[#171613] space-y-2">
                <div className="text-xs font-semibold text-[#1D1B18] dark:text-[#F2ECE4]">
                  What changed
                </div>
                <ul className="space-y-1.5 text-xs font-mono text-[#3B3630] dark:text-[#D1C9BE]">
                  {currentStep.whatChanged.map((item, i) => (
                    <li key={i} className="leading-relaxed">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Quick command preview */}
            {currentStep.command && (
              <div className="p-3 rounded-xl border border-[#DDD2C4] dark:border-[#2E2B26] bg-[#1E1D1A] text-[#F2ECE4] space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#A39A8E]">
                  <Terminal className="w-3 h-3" />
                  <span>kubectl CLI</span>
                </div>
                <code className="block text-[11.5px] text-[#C5E6A6] break-all leading-relaxed">
                  $ {currentStep.command}
                </code>
              </div>
            )}

            {/* Step Navigation Buttons */}
            <div className="pt-2 flex items-center gap-2.5">
              <button
                type="button"
                disabled={isFirst}
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#DDD2C4] dark:border-[#3A3630] bg-[#FAF6F0] dark:bg-[#23211D] text-xs font-semibold text-[#1D1B18] dark:text-[#F2ECE4] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#EFE5D8] dark:hover:bg-[#2B2924] transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>

              {!isLast && nextStep ? (
                <button
                  type="button"
                  onClick={() => setStepIdx((i) => i + 1)}
                  className="ink-btn flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#1D1B18] bg-[#C5E6A6] text-xs font-bold text-[#1D1B18] cursor-pointer whitespace-nowrap truncate"
                >
                  <span className="truncate">Next: {nextStep.shortTitle}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              ) : hasNextLesson ? (
                <button
                  type="button"
                  onClick={onGoNextLesson}
                  className="ink-btn flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#1D1B18] bg-[#C5E6A6] text-xs font-bold text-[#1D1B18] cursor-pointer whitespace-nowrap"
                >
                  <span>Next Lesson</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenPractice}
                  className="ink-btn flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#1D1B18] bg-[#C5E6A6] text-xs font-bold text-[#1D1B18] cursor-pointer whitespace-nowrap"
                >
                  <span>Try Hands-On Labs</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              )}
            </div>

            <div className="text-center text-[11px] font-mono text-[#7D7468] dark:text-[#8E867B]">
              ← → step · R replay · Space pause
            </div>
          </div>

          {/* You'll Learn Checklist Card */}
          <div className="rounded-2xl border border-[#DDD2C4] dark:border-[#2E2B26] bg-[#FCF9F4] dark:bg-[#1C1B18] p-5 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[#1D1B18] dark:text-[#F2ECE4]">
              <span>You’ll learn</span>
              <span className="font-mono text-[11px] text-[#665F55] dark:text-[#A39A8E]">
                {lesson.ckaDomain}
              </span>
            </div>
            <ul className="space-y-2.5 text-[13px] text-[#443F38] dark:text-[#C7BEB2]">
              {lesson.objectives.map((obj, idx) => {
                const reached = idx < completedObjectivesCount || isCompleted;
                return (
                  <li key={idx} className="flex items-start gap-2.5 leading-snug">
                    {reached ? (
                      <CheckSquare className="w-4 h-4 mt-0.5 shrink-0 text-[#4F772D] dark:text-[#C5E6A6]" />
                    ) : (
                      <Square className="w-4 h-4 mt-0.5 shrink-0 text-[#B8AA98] dark:text-[#57524A]" />
                    )}
                    <span>{obj}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
