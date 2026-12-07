import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Circle,
  Flame,
  Bookmark,
  RotateCcw,
  BookOpen,
  Filter,
} from 'lucide-react';
import { SubjectCurriculum, UnitCurriculum } from '../../../data/curriculumData';
import { Lesson, ImportanceLevel } from '../../../types';
import { clsx } from 'clsx';

interface SyllabusTreeProps {
  curriculum?: SubjectCurriculum;
  units?: UnitCurriculum[];
  activeLessonSlug?: string;
  className?: string;
  onSelectLesson?: (lesson: Lesson) => void;
}

export const SyllabusTree: React.FC<SyllabusTreeProps> = ({
  curriculum,
  units: propUnits,
  activeLessonSlug,
  className,
  onSelectLesson,
}) => {
  const navigate = useNavigate();
  const unitsList: UnitCurriculum[] = propUnits || curriculum?.units || [];

  const [expandedUnits, setExpandedUnits] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    unitsList.forEach((u, i) => {
      init[u.id] = i === 0; // Expand first unit by default
    });
    return init;
  });

  // Sync expanded state when unitsList loads
  useEffect(() => {
    if (unitsList.length > 0) {
      setExpandedUnits((prev) => {
        if (Object.keys(prev).length > 0) return prev;
        const init: Record<string, boolean> = {};
        unitsList.forEach((u, i) => {
          init[u.id] = i === 0;
        });
        return init;
      });
    }
  }, [unitsList]);

  const [filterMode, setFilterMode] = useState<'all' | 'high_yield' | 'incomplete' | 'completed'>('all');

  const toggleUnit = (unitId: string) => {
    setExpandedUnits((prev) => ({ ...prev, [unitId]: !prev[unitId] }));
  };

  const getImportanceBadge = (level: ImportanceLevel) => {
    switch (level) {
      case 'high_yield':
        return (
          <span className="flex items-center gap-0.5 text-[10px] font-mono font-bold bg-amber-100 text-amber-900 border border-amber-300 px-1.5 py-0.2 rounded shadow-xs">
            <Flame className="w-2.5 h-2.5 text-amber-600 fill-amber-500" />
            <span>High-Yield</span>
          </span>
        );
      case 'core':
        return (
          <span className="text-[10px] font-mono text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded">
            Core
          </span>
        );
      default:
        return null;
    }
  };

  const handleLessonClick = (lesson: Lesson, unitSlug?: string, topicSlug?: string) => {
    if (onSelectLesson) {
      onSelectLesson(lesson);
    } else {
      navigate(`/learn/${lesson.subjectCode || 'BANGLA'}/${unitSlug || 'unit-01'}/${topicSlug || 'topic-01'}/${lesson.slug}`);
    }
  };

  return (
    <div className={clsx('space-y-4 select-none', className)}>
      {/* Quick Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-surface-100/80 rounded-xl border border-surface-200 text-xs font-mono">
        <div className="flex items-center gap-1">
          <Filter className="w-3.5 h-3.5 text-dark-500 ml-1.5" />
          <span className="text-dark-500 font-semibold uppercase text-[10px]">ফিল্টার:</span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {[
            { mode: 'all', label: 'সকল পাঠ' },
            { mode: 'high_yield', label: '★ High-Yield' },
            { mode: 'incomplete', label: 'বাকি পাঠ' },
            { mode: 'completed', label: 'পড়া শেষ' },
          ].map((item) => (
            <button
              key={item.mode}
              onClick={() => setFilterMode(item.mode as any)}
              className={clsx(
                'px-2.5 py-1 rounded-lg text-xs font-medium transition-all',
                filterMode === item.mode
                  ? 'bg-dark-900 text-white font-bold shadow-xs'
                  : 'text-dark-600 hover:bg-white hover:text-dark-900'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Units Tree */}
      <div className="space-y-3">
        {unitsList.length === 0 ? (
          <div className="p-8 text-center bg-surface-50 rounded-2xl border border-surface-200">
            <BookOpen className="w-6 h-6 text-dark-400 mx-auto mb-1.5" />
            <p className="text-xs font-mono text-dark-500">কোনো অধ্যায় বা পাঠ পাওয়া যায়নি।</p>
          </div>
        ) : (
          unitsList.map((unit, unitIdx) => {
            const isExpanded = !!expandedUnits[unit.id];
            const allUnitLessons = unit.subtopics.flatMap((st) => st.lessons);
            const completedCount = allUnitLessons.filter((l) => l.isCompleted).length;
            const unitProgressPct = allUnitLessons.length > 0
              ? Math.round((completedCount / allUnitLessons.length) * 100)
              : 0;

            return (
              <div
                key={unit.id || unitIdx}
                className="bg-white rounded-2xl border border-surface-200 shadow-subtle overflow-hidden transition-all duration-200"
              >
                {/* Unit Header Accordion Bar */}
                <button
                  onClick={() => toggleUnit(unit.id)}
                  className="w-full px-4 py-3.5 flex items-center justify-between bg-surface-50/70 hover:bg-surface-100/80 transition-colors text-left"
                >
                  <div className="flex items-center gap-3 min-w-0 pr-2">
                    <div className="w-6 h-6 rounded-lg bg-white border border-surface-200 text-dark-600 flex items-center justify-center shrink-0">
                      {isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono font-bold text-brand-700 bg-brand-50 px-1.5 py-0.2 rounded">
                          অধ্যায় {unitIdx + 1}
                        </span>
                        <span className="text-xs font-bold text-dark-900 font-sans truncate">
                          {unit.titleBn}
                        </span>
                      </div>
                      <p className="text-[10px] font-mono text-dark-400 truncate mt-0.5">
                        {unit.titleEn}
                      </p>
                    </div>
                  </div>

                  {/* Unit Meta Badges */}
                  <div className="flex items-center gap-3 shrink-0 text-xs font-mono">
                    <span className="hidden sm:inline text-dark-500 text-[11px]">
                      {completedCount}/{allUnitLessons.length} সম্পন্ন
                    </span>
                    <span className="font-bold text-dark-900 bg-white px-2 py-0.5 rounded border border-surface-200 text-[11px]">
                      {unitProgressPct}%
                    </span>
                  </div>
                </button>

                {/* Subtopics & Lessons Container */}
                {isExpanded && (
                  <div className="p-3 space-y-4 divide-y divide-surface-100">
                    {unit.subtopics.map((subtopic) => {
                      // Filter lessons according to mode
                      const filteredLessons = subtopic.lessons.filter((lesson) => {
                        if (filterMode === 'high_yield') return lesson.importanceLevel === 'high_yield';
                        if (filterMode === 'incomplete') return !lesson.isCompleted;
                        if (filterMode === 'completed') return lesson.isCompleted;
                        return true;
                      });

                      if (filteredLessons.length === 0 && filterMode !== 'all') return null;

                      return (
                        <div key={subtopic.id} className="pt-3 first:pt-0 space-y-2">
                          {/* Subtopic Header */}
                          <div className="flex items-center justify-between px-2 text-[11px] font-mono text-dark-500">
                            <span className="font-bold text-dark-700 font-sans">
                              {subtopic.titleBn}
                            </span>
                            {subtopic.weightPercentage && (
                              <span className="text-[10px] text-dark-400">
                                ওয়েটেজ ~{subtopic.weightPercentage}%
                              </span>
                            )}
                          </div>

                          {/* Lessons List */}
                          <div className="space-y-1.5">
                            {filteredLessons.map((lesson) => {
                              const isActive = activeLessonSlug === lesson.slug;

                              return (
                                <div
                                  key={lesson.id}
                                  onClick={() => handleLessonClick(lesson, unit.slug, subtopic.slug)}
                                  className={clsx(
                                    'group flex items-start justify-between p-3 rounded-xl border transition-all cursor-pointer',
                                    isActive
                                      ? 'bg-brand-50/70 border-brand-400 shadow-sm ring-1 ring-brand-400'
                                      : 'bg-surface-50/40 hover:bg-surface-100/70 border-surface-200/80 hover:border-surface-300'
                                  )}
                                >
                                  {/* Left: Completion Icon & Titles */}
                                  <div className="flex items-start gap-3 min-w-0 pr-2">
                                    <div className="mt-0.5 shrink-0">
                                      {lesson.isCompleted ? (
                                        <CheckCircle2 className="w-4 h-4 text-emerald-600 fill-emerald-100" />
                                      ) : (
                                        <Circle className="w-4 h-4 text-dark-300 group-hover:text-dark-500 transition-colors" />
                                      )}
                                    </div>

                                    <div className="space-y-1 min-w-0">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <h4
                                          className={clsx(
                                            'text-xs font-bold font-sans tracking-tight',
                                            isActive
                                              ? 'text-brand-950'
                                              : 'text-dark-900 group-hover:text-dark-950'
                                          )}
                                        >
                                          {lesson.titleBn}
                                        </h4>
                                        {getImportanceBadge(lesson.importanceLevel)}
                                      </div>

                                      {lesson.subtitleBn && (
                                        <p className="text-[11px] text-dark-500 font-sans line-clamp-1">
                                          {lesson.subtitleBn}
                                        </p>
                                      )}

                                      {/* Tags & Time meta */}
                                      <div className="flex items-center gap-2 pt-0.5 text-[10px] font-mono text-dark-400">
                                        <span>⏱ {lesson.readTimeMinutes} মিনিট পাঠ</span>
                                        {lesson.pyqCount && lesson.pyqCount > 0 ? (
                                          <>
                                            <span>•</span>
                                            <span className="text-amber-700 font-bold">
                                              ★ {lesson.pyqCount}টি বিসিএস প্রশ্ন
                                            </span>
                                          </>
                                        ) : null}
                                        {lesson.isBookmarked && (
                                          <>
                                            <span>•</span>
                                            <span className="text-brand-600 font-semibold flex items-center gap-0.5">
                                              <Bookmark className="w-2.5 h-2.5 fill-brand-500" /> বুকমার্কড
                                            </span>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  {/* Right Action */}
                                  <div className="shrink-0 flex items-center gap-1.5 mt-1">
                                    {lesson.masteryScore !== undefined && lesson.masteryScore > 0 && (
                                      <span className="text-[10px] font-mono font-bold bg-white text-emerald-800 border border-emerald-200 px-1.5 py-0.2 rounded">
                                        {lesson.masteryScore}%
                                      </span>
                                    )}
                                    <span
                                      className={clsx(
                                        'text-[10px] font-mono font-bold px-2 py-1 rounded-lg transition-colors',
                                        isActive
                                          ? 'bg-brand-600 text-white'
                                          : 'bg-white text-dark-700 border border-surface-200 group-hover:bg-dark-900 group-hover:text-white'
                                      )}
                                    >
                                      {isActive ? 'পড়ছেন' : 'পড়ুন'}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
