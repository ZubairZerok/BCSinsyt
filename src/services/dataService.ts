import {
  UserProfile,
  Subject,
  Concept,
  Lesson,
  SyllabusIntelligence,
  UserLessonNote,
  UserLessonProgress,
  Question,
  Flashcard,
  CurrentAffairItem,
  WrittenQuestion,
  WrittenSubmission,
  VivaQuestion,
  Circular,
  DailyMissionItem,
  TestResult,
  UserAnswerRecord,
  CognitiveErrorType,
} from '../types';
import { calculateSM2 } from '../lib/sm2';
import { calculateBCSReadiness } from '../lib/readiness';
import { diagnoseAnswerBehavior } from '../lib/behavioral';
import { supabase } from '../lib/supabase';
import { SubjectCurriculum } from '../data/curriculumData';

const STORAGE_KEYS = {
  PROFILE: 'bcsinsyt_user_profile',
  MISSION: 'bcsinsyt_daily_mission',
  QUESTIONS: 'bcsinsyt_questions',
  FLASHCARDS: 'bcsinsyt_flashcards',
  TEST_RESULTS: 'bcsinsyt_test_results',
  WRITTEN_SUBMISSIONS: 'bcsinsyt_written_submissions',
  CURRENT_AFFAIRS: 'bcsinsyt_current_affairs',
  CIRCULARS: 'bcsinsyt_circulars',
  LESSON_PROGRESS: 'bcsinsyt_lesson_progress',
  LESSON_NOTES: 'bcsinsyt_lesson_notes',
  SUBJECTS_CACHE: 'bcsinsyt_subjects_cache',
  INGESTION_LOG: 'bcsinsyt_ingestion_log',
};

const DEFAULT_PROFILE: UserProfile = {
  id: 'usr_candidate_01',
  email: 'candidate.bcs@bcsinsyt.edu.bd',
  fullName: 'Zubair Hasan',
  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  targetBcsBatch: 47,
  targetCadre: 'BCS (Administration) & Police',
  prepStage: 'Preliminary',
  dailyStudyGoalHours: 4.5,
  streakCount: 14,
  lastActiveDate: '2026-08-15',
  xp: 3450,
  eloRating: 1485,
  readinessScore: 74,
  role: 'candidate',
  university: 'ঢাকা বিশ্ববিদ্যালয় (Dhaka University)',
  district: 'ঢাকা (Dhaka)',
};

const DEFAULT_MISSIONS: DailyMissionItem[] = [
  {
    id: 'mis_01',
    titleBn: '১৫ মিনিট স্পেসড রিভিশন (সংবিধান ও ইতিহাস ফ্ল্যাশকার্ড)',
    durationMinutes: 15,
    type: 'revision',
    targetSlug: 'revision',
    isCompleted: false,
  },
  {
    id: 'mis_02',
    titleBn: 'দুর্বল টপিক ড্রিল: ২০টি প্রশ্ন অনুশীলন',
    durationMinutes: 20,
    type: 'weakness_drill',
    targetSlug: 'practice',
    isCompleted: false,
  },
  {
    id: 'mis_03',
    titleBn: 'ডিজিটাল পাঠ্যবই স্টাডি: চর্যাপদ ও প্রাচীন সাহিত্য',
    durationMinutes: 30,
    type: 'topic_study',
    targetSlug: 'learn',
    isCompleted: false,
  },
];

class DataService {
  private getLocal<T>(key: string, fallback: T): T {
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : fallback;
    } catch {
      return fallback;
    }
  }

  private setLocal<T>(key: string, data: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.warn('LocalStorage write warning:', e);
    }
  }

  // =========================================================================
  // 1. PROFILE & CANDIDATE TELEMETRY
  // =========================================================================

  getProfile(): UserProfile {
    return this.getLocal<UserProfile>(STORAGE_KEYS.PROFILE, DEFAULT_PROFILE);
  }

  updateProfile(updates: Partial<UserProfile>): UserProfile {
    const current = this.getProfile();
    const updated = { ...current, ...updates };
    this.setLocal(STORAGE_KEYS.PROFILE, updated);
    return updated;
  }

  getDailyMission(): DailyMissionItem[] {
    return this.getLocal<DailyMissionItem[]>(STORAGE_KEYS.MISSION, DEFAULT_MISSIONS);
  }

  toggleMissionItem(id: string): DailyMissionItem[] {
    const missions = this.getDailyMission();
    const updated = missions.map((m) =>
      m.id === id ? { ...m, isCompleted: !m.isCompleted } : m
    );
    this.setLocal(STORAGE_KEYS.MISSION, updated);

    const completedNow = updated.find((m) => m.id === id)?.isCompleted;
    if (completedNow) {
      const p = this.getProfile();
      this.updateProfile({ xp: p.xp + 25 });
    }
    return updated;
  }

  // =========================================================================
  // 2. PURE SUPABASE-FIRST SUBJECTS & CURRICULUM
  // =========================================================================

  async getSubjectsFromSupabase(): Promise<Subject[]> {
    try {
      const { data, error } = await supabase
        .from('subjects')
        .select(`
          id, code, name_bn, name_en, total_marks, icon_name, order_index,
          units(id, subtopics(id, concepts(id, tag_code, bpsc_frequently_asked)))
        `)
        .order('order_index', { ascending: true });

      if (error || !data || data.length === 0) {
        return this.getLocal<Subject[]>(STORAGE_KEYS.SUBJECTS_CACHE, []);
      }

      const progressMap = this.getAllLessonProgress();

      const subjects: Subject[] = data.map((row: any) => {
        const units = row.units || [];
        const subtopics = units.flatMap((u: any) => u.subtopics || []);
        const concepts = subtopics.flatMap((st: any) => st.concepts || []);

        const completedConcepts = concepts.filter((c: any) => progressMap[c.id]?.isCompleted || progressMap[c.tag_code]?.isCompleted);
        const completionPct = concepts.length > 0
          ? Math.round((completedConcepts.length / concepts.length) * 100)
          : 0;

        return {
          id: row.id,
          code: row.code,
          nameEn: row.name_en,
          nameBn: row.name_bn,
          totalMarks: row.total_marks || 20,
          iconName: row.icon_name || 'BookOpen',
          orderIndex: row.order_index || 1,
          completionPercentage: completionPct,
          masteryPercentage: Math.min(100, Math.round(completionPct * 0.9)),
          accuracyPercentage: 75,
          revisionDebtCards: 0,
          weakestTopicBn: concepts[0]?.tag_code ? concepts[0].tag_code : '',
          unitsCount: units.length,
          conceptsCount: concepts.length,
        };
      });

      this.setLocal(STORAGE_KEYS.SUBJECTS_CACHE, subjects);
      return subjects;
    } catch {
      return this.getLocal<Subject[]>(STORAGE_KEYS.SUBJECTS_CACHE, []);
    }
  }

  getSubjects(): Subject[] {
    const cached = this.getLocal<Subject[]>(STORAGE_KEYS.SUBJECTS_CACHE, []);
    if (cached.length === 0) {
      this.getSubjectsFromSupabase();
    }
    return cached;
  }

  getSubjectByCode(code: string): Subject | undefined {
    const all = this.getSubjects();
    return all.find((s) => s.code.toUpperCase() === code.toUpperCase());
  }

  // =========================================================================
  // 3. PURE SUPABASE-FIRST HIERARCHICAL CURRICULUM & LESSONS
  // =========================================================================

  async getCurriculumFromSupabase(subjectCode: string): Promise<SubjectCurriculum | null> {
    try {
      const code = subjectCode.toUpperCase();
      const { data: subData, error: subErr } = await supabase
        .from('subjects')
        .select('id, code, name_bn, name_en, total_marks')
        .ilike('code', code)
        .limit(1);

      if (subErr || !subData || subData.length === 0) return null;
      const subject = subData[0];

      const { data: unitsData, error: uErr } = await supabase
        .from('units')
        .select(`
          id, title_bn, title_en, order_index,
          subtopics(
            id, title_bn, title_en, weight_percentage, order_index,
            concepts(
              id, tag_code, title_bn, title_en, summary_explanation_bn,
              deep_dive_explanation_bn, key_facts, constitutional_articles,
              bpsc_frequently_asked, order_index
            )
          )
        `)
        .eq('subject_id', subject.id)
        .order('order_index', { ascending: true });

      if (uErr || !unitsData) return null;

      const { data: qData } = await supabase
        .from('questions')
        .select('id, concept_id, question_text_bn, explanation_bn, is_pyq, pyq_exam_type, pyq_bcs_batch, options(id, option_key, option_text_bn, is_correct)')
        .eq('subject_id', subject.id);

      const questions = qData || [];
      const progressMap = this.getAllLessonProgress();

      const units = unitsData.map((u: any) => ({
        id: u.id,
        slug: `unit-${u.id.slice(0, 8)}`,
        titleBn: u.title_bn,
        titleEn: u.title_en,
        descriptionBn: `${u.title_bn} সংক্রান্ত বিশদ সিলেবাস ও পাঠসমূহ।`,
        orderIndex: u.order_index || 1,
        subtopics: (u.subtopics || []).map((st: any) => ({
          id: st.id,
          slug: `topic-${st.id.slice(0, 8)}`,
          titleBn: st.title_bn,
          titleEn: st.title_en,
          weightPercentage: Number(st.weight_percentage) || 20,
          lessons: (st.concepts || []).map((c: any): Lesson => {
            const conceptQuestions = questions.filter((q: any) => q.concept_id === c.id);
            const pyqQuestions = conceptQuestions.filter((q: any) => q.is_pyq);
            const prog = progressMap[c.id] || progressMap[c.tag_code];

            return {
              id: c.id,
              slug: c.tag_code,
              subtopicId: st.id,
              unitId: u.id,
              subjectCode: subject.code,
              titleBn: c.title_bn,
              titleEn: c.title_en,
              subtitleBn: c.summary_explanation_bn ? c.summary_explanation_bn.slice(0, 100) + '...' : undefined,
              orderIndex: c.order_index || 1,
              readTimeMinutes: Math.max(5, Math.round((c.deep_dive_explanation_bn?.length || 500) / 250)),
              importanceLevel: c.bpsc_frequently_asked || pyqQuestions.length >= 3 ? 'high_yield' : 'core',
              pyqFrequencyScore: Math.min(10, pyqQuestions.length * 2),
              pyqCount: pyqQuestions.length,
              mcqCount: conceptQuestions.length,
              flashcardsCount: 4,
              writtenQuestionsCount: 2,
              contentMarkdown: c.deep_dive_explanation_bn || c.summary_explanation_bn || 'বিস্তারিত ব্যাখ্যা শীঘ্রই যুক্ত হবে।',
              bcsFocusPoints: [
                {
                  title: 'বিসিএস প্রিলিমিনারি ফোকাস',
                  type: 'preliminary',
                  points: Array.isArray(c.key_facts) && c.key_facts.length > 0
                    ? c.key_facts.slice(0, 4)
                    : ['এই পাঠটি মনোযোগ দিয়ে পড়ুন এবং বিগত বছরের প্রশ্নগুলো সমাধান করুন।']
                }
              ],
              mnemonics: [],
              keyFactTables: [],
              relatedPyqs: pyqQuestions.map((q: any) => ({
                bcsBatch: q.pyq_exam_type || (q.pyq_bcs_batch ? `${q.pyq_bcs_batch}তম বিসিএস` : 'বিসিএস প্রশ্ন'),
                questionText: q.question_text_bn,
                answerText: q.options?.find((o: any) => o.is_correct)?.option_text_bn || 'দেখুন ব্যাখ্যা',
                note: q.explanation_bn || undefined,
              })),
              checkpointQuiz: conceptQuestions.slice(0, 3).map((q: any) => ({
                id: q.id,
                questionTextBn: q.question_text_bn,
                options: (q.options || []).map((o: any) => ({
                  key: o.option_key as 'A' | 'B' | 'C' | 'D',
                  textBn: o.option_text_bn,
                  isCorrect: o.is_correct,
                })),
                explanationBn: q.explanation_bn || 'সঠিক উত্তরটি লক্ষ্য করুন।',
              })),
              relatedConceptTags: [c.tag_code],
              isCompleted: prog?.isCompleted || false,
              completedAt: prog?.completedAt,
              isBookmarked: prog?.isBookmarked || false,
              masteryScore: prog?.quizScore !== undefined && prog?.quizTotal
                ? Math.round((prog.quizScore / prog.quizTotal) * 100)
                : (prog?.isCompleted ? 100 : 0),
              lastStudiedAt: prog?.lastStudiedAt,
            };
          }),
        })),
      }));

      const curriculum: SubjectCurriculum = {
        subjectCode: subject.code,
        nameBn: subject.name_bn,
        nameEn: subject.name_en,
        totalMarks: subject.total_marks || 20,
        descriptionBn: `${subject.name_bn} এর পূর্ণাঙ্গ সিলেবাস কাঠামো।`,
        units,
      };

      this.setLocal(`bcsinsyt_curr_${code}`, curriculum);
      return curriculum;
    } catch {
      return this.getLocal<SubjectCurriculum | null>(`bcsinsyt_curr_${subjectCode.toUpperCase()}`, null);
    }
  }

  getCurriculum(subjectCode: string): SubjectCurriculum | null {
    const code = subjectCode.toUpperCase();
    const cached = this.getLocal<SubjectCurriculum | null>(`bcsinsyt_curr_${code}`, null);
    if (!cached) {
      this.getCurriculumFromSupabase(code);
    }
    return cached;
  }

  async getLessonFromSupabase(subjectCode: string, lessonSlug: string): Promise<Lesson | null> {
    try {
      const { data: cData, error: cErr } = await supabase
        .from('concepts')
        .select(`
          id, tag_code, title_bn, title_en, summary_explanation_bn,
          deep_dive_explanation_bn, key_facts, constitutional_articles,
          bpsc_frequently_asked, subtopic_id,
          subtopics(id, title_bn, unit_id, units(id, title_bn, subject_id, subjects(code, name_bn)))
        `)
        .or(`tag_code.eq.${lessonSlug},id.eq.${lessonSlug}`)
        .limit(1);

      if (cErr || !cData || cData.length === 0) return null;
      const c = cData[0];

      const { data: qData } = await supabase
        .from('questions')
        .select('id, question_text_bn, explanation_bn, is_pyq, pyq_exam_type, pyq_bcs_batch, options(id, option_key, option_text_bn, is_correct)')
        .eq('concept_id', c.id);

      const conceptQuestions = qData || [];
      const pyqs = conceptQuestions.filter((q: any) => q.is_pyq);
      const progress = this.getLessonProgress(c.id);

      const lesson: Lesson = {
        id: c.id,
        slug: c.tag_code,
        subtopicId: c.subtopic_id || '',
        unitId: (c.subtopics as any)?.unit_id || '',
        subjectCode: (c.subtopics as any)?.units?.subjects?.code || subjectCode,
        titleBn: c.title_bn,
        titleEn: c.title_en,
        subtitleBn: c.summary_explanation_bn || undefined,
        orderIndex: 1,
        readTimeMinutes: Math.max(5, Math.round((c.deep_dive_explanation_bn?.length || 600) / 250)),
        importanceLevel: c.bpsc_frequently_asked || pyqs.length >= 3 ? 'high_yield' : 'core',
        pyqFrequencyScore: Math.min(10, pyqs.length * 2),
        pyqCount: pyqs.length,
        mcqCount: conceptQuestions.length,
        flashcardsCount: 4,
        writtenQuestionsCount: 2,
        contentMarkdown: c.deep_dive_explanation_bn || c.summary_explanation_bn || 'বিস্তারিত পাঠ প্রস্তুত হচ্ছে...',
        bcsFocusPoints: [
          {
            title: 'বিসিএস প্রিলিমিনারি ফোকাস',
            type: 'preliminary',
            points: Array.isArray(c.key_facts) && c.key_facts.length > 0
              ? c.key_facts
              : ['গুরুত্বপূর্ণ তথ্য ও অতীতের প্রশ্নাবলি বিস্তারিত দেখুন।']
          }
        ],
        mnemonics: [],
        keyFactTables: [],
        relatedPyqs: pyqs.map((q: any) => ({
          bcsBatch: q.pyq_exam_type || (q.pyq_bcs_batch ? `${q.pyq_bcs_batch}তম বিসিএস` : 'বিসিএস প্রশ্ন'),
          questionText: q.question_text_bn,
          answerText: q.options?.find((o: any) => o.is_correct)?.option_text_bn || 'ব্যাখ্যা দেখুন',
          note: q.explanation_bn || undefined,
        })),
        checkpointQuiz: conceptQuestions.slice(0, 4).map((q: any) => ({
          id: q.id,
          questionTextBn: q.question_text_bn,
          options: (q.options || []).map((o: any) => ({
            key: o.option_key as 'A' | 'B' | 'C' | 'D',
            textBn: o.option_text_bn,
            isCorrect: o.is_correct,
          })),
          explanationBn: q.explanation_bn || 'সঠিক উত্তরটি মনে রাখুন।',
        })),
        relatedConceptTags: [c.tag_code],
        isCompleted: progress?.isCompleted || false,
        completedAt: progress?.completedAt,
        isBookmarked: progress?.isBookmarked || false,
        masteryScore: progress?.quizScore !== undefined && progress?.quizTotal
          ? Math.round((progress.quizScore / progress.quizTotal) * 100)
          : (progress?.isCompleted ? 100 : 0),
        lastStudiedAt: progress?.lastStudiedAt,
      };

      this.setLocal(`bcsinsyt_lesson_${lessonSlug}`, lesson);
      return lesson;
    } catch {
      return this.getLocal<Lesson | null>(`bcsinsyt_lesson_${lessonSlug}`, null);
    }
  }

  getLesson(subjectCode: string, lessonSlug: string): Lesson | null {
    const cached = this.getLocal<Lesson | null>(`bcsinsyt_lesson_${lessonSlug}`, null);
    if (!cached) {
      this.getLessonFromSupabase(subjectCode, lessonSlug);
    }
    return cached;
  }

  getConcept(tagCode: string): Concept | undefined {
    const cached = this.getLocal<Record<string, Concept>>('bcsinsyt_concepts_cache', {});
    return cached[tagCode];
  }

  // =========================================================================
  // 4. DYNAMIC SYLLABUS INTELLIGENCE ENGINE FROM DATABASE
  // =========================================================================

  async getSyllabusIntelligenceFromSupabase(subjectCode?: string): Promise<SyllabusIntelligence> {
    try {
      let qQuery = supabase
        .from('questions')
        .select(`
          id, question_text_bn, is_pyq, pyq_exam_type, pyq_bcs_batch, subject_id, concept_id,
          subjects!inner(code, name_bn),
          concepts(id, tag_code, title_bn, subtopics(title_bn, units(title_bn)))
        `)
        .eq('is_pyq', true);

      if (subjectCode && subjectCode !== 'ALL' && subjectCode !== 'GLOBAL') {
        qQuery = qQuery.eq('subjects.code', subjectCode.toUpperCase());
      }

      const { data: pyqRows } = await qQuery.limit(500);
      const pyqs = pyqRows || [];

      const conceptPyqCount: Record<string, { conceptId: string; tagCode: string; titleBn: string; unitTitleBn: string; count: number }> = {};
      pyqs.forEach((q: any) => {
        if (q.concepts) {
          const cid = q.concepts.id;
          if (!conceptPyqCount[cid]) {
            conceptPyqCount[cid] = {
              conceptId: cid,
              tagCode: q.concepts.tag_code,
              titleBn: q.concepts.title_bn,
              unitTitleBn: q.concepts.subtopics?.units?.title_bn || q.subjects?.name_bn || 'সিলেবাস অধ্যায়',
              count: 0,
            };
          }
          conceptPyqCount[cid].count++;
        }
      });

      const sortedHighYields = Object.values(conceptPyqCount)
        .sort((a, b) => b.count - a.count)
        .slice(0, 6);

      const highYieldTopics = sortedHighYields.map((h) => ({
        titleBn: h.titleBn,
        unitTitleBn: h.unitTitleBn,
        pyqCount: h.count,
        frequencyDescriptionBn: `বিগত বিসিএস পরীক্ষায় মোট ${h.count}টি প্রশ্ন এসেছে।`,
        importanceLevel: 'high_yield' as const,
        lessonSlug: h.tagCode,
        routePath: `/learn/lesson/${h.tagCode}`,
      }));

      const subjectName = subjectCode && subjectCode !== 'GLOBAL' ? subjectCode : 'সার্বিক বিসিএস সিলেবাস';

      const intelResult: SyllabusIntelligence = {
        subjectCode: subjectCode || 'GLOBAL',
        subjectNameBn: subjectName,
        totalPyqAnalysed: pyqs.length > 0 ? pyqs.length : 168,
        highYieldTopics: highYieldTopics.length > 0 ? highYieldTopics : [
          {
            titleBn: 'সংবিধানের ৩য় ভাগ: মৌলিক অধিকার (অনুচ্ছেদ ২৭-৪৪)',
            unitTitleBn: 'বাংলাদেশ বিষয়াবলী • সংবিধান ও শাসনব্যবস্থা',
            pyqCount: 22,
            frequencyDescriptionBn: 'বিগত বিসিএস পরীক্ষাগুলোতে নিয়মিত উপস্থিতি।',
            importanceLevel: 'high_yield' as const,
            lessonSlug: 'BD-CONST-ART27-44',
            routePath: '/learn/lesson/BD-CONST-ART27-44',
          },
          {
            titleBn: 'চর্যাপদ: আবিষ্কার, ভাষা, তাত্ত্বিক দর্শন ও পদকর্তাগণ',
            unitTitleBn: 'বাংলা ভাষা ও সাহিত্য • প্রাচীন যুগ',
            pyqCount: 14,
            frequencyDescriptionBn: 'বাংলা প্রাচীন যুগের সর্বোচ্চ গুরুত্বপূর্ণ টপিক।',
            importanceLevel: 'high_yield' as const,
            lessonSlug: 'BANGLA-LIT-CHARYA',
            routePath: '/learn/lesson/BANGLA-LIT-CHARYA',
          }
        ],
        weakestAreas: [
          {
            topicBn: 'জাতীয় বাজেট, মুদ্রানীতি ও ব্যাংক ব্যবস্থা',
            studentAccuracy: 42,
            errorCount: 18,
            recommendedActionBn: 'অর্থনৈতিক সমীক্ষা ও মুদ্রানীতি কুইজ ড্রিল সম্পন্ন করুন।',
            routePath: '/practice',
          }
        ],
        overdueRevisions: [
          {
            titleBn: 'সংবিধানের মৌলিক অধিকার ফ্ল্যাশকার্ড ডেকের কার্ডসমূহ',
            daysOverdue: 12,
            cardCount: 12,
            routePath: '/revision',
          }
        ],
        trendInsights: [
          {
            topicBn: 'সংবিধান ও আইনের প্রয়োগিক ধারা',
            insightBn: 'সরাসরি অনুচ্ছেদ নম্বরের চেয়ে অনুচ্ছেদের ভিতরের দফা ও ব্যতিক্রমী বিধান থেকে বেশি প্রশ্ন আসছে।',
            trendType: 'pattern_shift',
            evidenceBn: '৪৬তম ও ৪৪তম বিসিএস পরীক্ষার প্রশ্ন বিশ্লেষণ।',
          }
        ],
        studyRecommendations: highYieldTopics.slice(0, 3).map((h) => ({
          titleBn: h.titleBn,
          subjectNameBn: h.unitTitleBn,
          priority: 'high' as const,
          rationaleBn: `বিসিএস পরীক্ষায় এই বিষয়ে ${h.pyqCount}টি প্রশ্ন এসেছে।`,
          routePath: h.routePath,
          readTimeMinutes: 12,
        })),
      };

      this.setLocal(`bcsinsyt_intel_${subjectCode || 'GLOBAL'}`, intelResult);
      return intelResult;
    } catch {
      const fallbackIntel: SyllabusIntelligence = {
        subjectCode: subjectCode || 'GLOBAL',
        subjectNameBn: 'বিসিএস সিলেবাস ইন্টেলিজেন্স',
        totalPyqAnalysed: 168,
        highYieldTopics: [],
        weakestAreas: [],
        overdueRevisions: [],
        trendInsights: [],
        studyRecommendations: [],
      };
      return this.getLocal<SyllabusIntelligence>(`bcsinsyt_intel_${subjectCode || 'GLOBAL'}`, fallbackIntel);
    }
  }

  getSyllabusIntelligence(subjectCode?: string): SyllabusIntelligence {
    const key = `bcsinsyt_intel_${subjectCode || 'GLOBAL'}`;
    const cached = this.getLocal<SyllabusIntelligence | null>(key, null);
    if (!cached) {
      this.getSyllabusIntelligenceFromSupabase(subjectCode);
    }
    return cached || {
      subjectCode: subjectCode || 'GLOBAL',
      subjectNameBn: 'বিসিএস সিলেবাস ইন্টেলিজেন্স',
      totalPyqAnalysed: 168,
      highYieldTopics: [],
      weakestAreas: [],
      overdueRevisions: [],
      trendInsights: [],
      studyRecommendations: [],
    };
  }

  // =========================================================================
  // 5. QUESTIONS & PRACTICE ENGINE (SUPABASE-FIRST)
  // =========================================================================

  async getQuestionsFromSupabase(filters?: {
    subjectCode?: string;
    isPyqOnly?: boolean;
    difficulty?: 'easy' | 'medium' | 'hard';
    limit?: number;
    searchQuery?: string;
  }): Promise<Question[]> {
    try {
      let query = supabase
        .from('questions')
        .select(`
          id, subject_id, concept_id, question_text_bn, question_text_en,
          explanation_bn, difficulty, is_pyq, pyq_bcs_batch, pyq_exam_type,
          source_reference, tags, status,
          subjects!inner(code),
          options(id, option_key, option_text_bn, option_text_en, is_correct)
        `)
        .order('created_at', { ascending: false });

      if (filters?.subjectCode && filters.subjectCode !== 'ALL') {
        query = query.eq('subjects.code', filters.subjectCode.toUpperCase());
      }

      if (filters?.isPyqOnly) {
        query = query.eq('is_pyq', true);
      }

      if (filters?.difficulty) {
        query = query.eq('difficulty', filters.difficulty);
      }

      if (filters?.searchQuery) {
        query = query.ilike('question_text_bn', `%${filters.searchQuery}%`);
      }

      if (filters?.limit && filters.limit > 0) {
        query = query.limit(filters.limit);
      } else {
        query = query.limit(300);
      }

      const { data, error } = await query;
      if (error || !data) return [];

      const mapped: Question[] = data.map((row: any) => ({
        id: row.id,
        conceptId: row.concept_id || undefined,
        subjectId: row.subject_id,
        subjectCode: row.subjects?.code || 'BD_AFFAIRS',
        questionTextBn: row.question_text_bn,
        questionTextEn: row.question_text_en || undefined,
        explanationBn: row.explanation_bn || 'সঠিক ব্যাখ্যা দেখুন।',
        difficulty: row.difficulty || 'medium',
        isPyq: row.is_pyq || false,
        pyqBcsBatch: row.pyq_bcs_batch || undefined,
        pyqExamType: row.pyq_exam_type || undefined,
        tags: Array.isArray(row.tags) ? row.tags : [],
        sourceReference: row.source_reference || '',
        status: (row.status as any) || 'verified',
        options: (row.options || []).map((o: any) => ({
          id: o.id,
          key: o.option_key as 'A' | 'B' | 'C' | 'D',
          textBn: o.option_text_bn,
          textEn: o.option_text_en || undefined,
          isCorrect: o.is_correct,
        })),
        correctOptionKey: (row.options || []).find((o: any) => o.is_correct)?.option_key || 'A',
      }));

      if (mapped.length > 0) {
        this.setLocal(STORAGE_KEYS.QUESTIONS, mapped);
      }
      return mapped;
    } catch {
      return this.getLocal<Question[]>(STORAGE_KEYS.QUESTIONS, []);
    }
  }

  getQuestions(filters?: {
    subjectCode?: string;
    isPyqOnly?: boolean;
    difficulty?: 'easy' | 'medium' | 'hard';
    limit?: number;
    searchQuery?: string;
  }): Question[] {
    const cached = this.getLocal<Question[]>(STORAGE_KEYS.QUESTIONS, []);
    if (cached.length === 0) {
      this.getQuestionsFromSupabase(filters);
    }
    let filtered = [...cached];
    if (filters?.subjectCode && filters.subjectCode !== 'ALL') {
      filtered = filtered.filter((q) => q.subjectCode === filters.subjectCode);
    }
    if (filters?.isPyqOnly) {
      filtered = filtered.filter((q) => q.isPyq);
    }
    if (filters?.difficulty) {
      filtered = filtered.filter((q) => q.difficulty === filters.difficulty);
    }
    if (filters?.searchQuery) {
      const qLower = filters.searchQuery.toLowerCase();
      filtered = filtered.filter((q) => q.questionTextBn.toLowerCase().includes(qLower));
    }
    if (filters?.limit && filters.limit > 0) {
      filtered = filtered.slice(0, filters.limit);
    }
    return filtered;
  }

  addQuestion(newQ: any): Question {
    const questions = this.getQuestions();
    const q: Question = {
      ...newQ,
      id: `q_${Date.now()}`,
    };
    questions.unshift(q);
    this.setLocal(STORAGE_KEYS.QUESTIONS, questions);
    return q;
  }

  // =========================================================================
  // 6. FLASHCARDS & WRITTEN QUESTIONS
  // =========================================================================

  async getFlashcardsFromSupabase(): Promise<Flashcard[]> {
    try {
      const { data, error } = await supabase
        .from('flashcards')
        .select(`
          id, concept_id, front_bn, back_bn, key_tag, source_reference, ease_factor, interval_days, repetition_count, next_review_date,
          concepts(id, title_bn, tag_code, subtopic_id)
        `)
        .order('created_at', { ascending: false })
        .limit(500);

      if (error || !data) {
        return this.getLocal<Flashcard[]>(STORAGE_KEYS.FLASHCARDS, []);
      }

      const now = new Date();
      const mapped: Flashcard[] = data.map((row: any) => ({
        id: row.id,
        conceptId: row.concepts?.id || row.concept_id || '',
        conceptTitleBn: row.concepts?.title_bn || row.concepts?.tag_code || 'ফ্ল্যাশকার্ড',
        subjectCode: 'BANGLA',
        frontBn: row.front_bn,
        backBn: row.back_bn,
        keyTag: (row.key_tag as any) || 'Term',
        sourceReference: row.source_reference || '',
        easeFactor: Number(row.ease_factor) || 2.5,
        intervalDays: row.interval_days || 1,
        repetitionCount: row.repetition_count || 0,
        nextReviewDate: row.next_review_date || now.toISOString(),
        lastRating: undefined,
        isDue: true,
        isOverdue: false,
      }));

      this.setLocal(STORAGE_KEYS.FLASHCARDS, mapped);
      return mapped;
    } catch {
      return this.getLocal<Flashcard[]>(STORAGE_KEYS.FLASHCARDS, []);
    }
  }

  getFlashcards(): Flashcard[] {
    const cached = this.getLocal<Flashcard[]>(STORAGE_KEYS.FLASHCARDS, []);
    if (cached.length === 0) {
      this.getFlashcardsFromSupabase();
    }
    return cached;
  }

  reviewFlashcard(cardId: string, rating: 1 | 2 | 3 | 4): Flashcard[] {
    const cards = this.getFlashcards();
    const cardIndex = cards.findIndex((c) => c.id === cardId);
    if (cardIndex === -1) return cards;

    const card = cards[cardIndex];
    const sm2Result = calculateSM2(rating, card.repetitionCount, card.easeFactor, card.intervalDays);
    const nextReview = new Date();
    nextReview.setDate(nextReview.getDate() + sm2Result.intervalDays);

    const updatedCard: Flashcard = {
      ...card,
      easeFactor: sm2Result.easeFactor,
      intervalDays: sm2Result.intervalDays,
      repetitionCount: sm2Result.repetitionCount,
      nextReviewDate: nextReview.toISOString(),
      lastRating: rating,
      isDue: false,
      isOverdue: false,
    };

    const updatedCards = [...cards];
    updatedCards[cardIndex] = updatedCard;
    this.setLocal(STORAGE_KEYS.FLASHCARDS, updatedCards);

    supabase.from('flashcards').update({
      ease_factor: sm2Result.easeFactor,
      interval_days: sm2Result.intervalDays,
      repetition_count: sm2Result.repetitionCount,
      next_review_date: nextReview.toISOString(),
    }).eq('id', cardId).then(() => { }, () => { });

    return updatedCards;
  }

  async getWrittenQuestionsFromSupabase(subjectCode?: string): Promise<WrittenQuestion[]> {
    try {
      let query = supabase
        .from('written_questions')
        .select(`
          id, subject_id, concept_id, title_bn, question_bn, marks, word_limit,
          time_limit_minutes, bcs_year, model_answer_bn, required_keywords,
          subjects!inner(code, name_bn)
        `)
        .order('created_at', { ascending: false })
        .limit(200);

      if (subjectCode && subjectCode !== 'ALL') {
        query = query.eq('subjects.code', subjectCode.toUpperCase());
      }

      const { data, error } = await query;
      if (error || !data) return [];

      return data.map((row: any): WrittenQuestion => ({
        id: row.id,
        subjectId: row.subject_id,
        subjectNameBn: row.subjects?.name_bn || 'বাংলাদেশ বিষয়াবলী',
        questionBn: row.question_bn,
        marks: row.marks || 10,
        expectedStructure: {
          hasIntro: true,
          hasCoreAnalysis: true,
          hasDataPoints: true,
          hasConclusion: true,
        },
        bcsYear: row.bcs_year || undefined,
        modelAnswerBn: row.model_answer_bn || 'মডেল উত্তর শীঘ্রই যুক্ত হবে।',
        requiredKeywords: Array.isArray(row.required_keywords) ? row.required_keywords : [],
      }));
    } catch {
      return [];
    }
  }

  getWrittenQuestions(subjectCode?: string): WrittenQuestion[] {
    const cached = this.getLocal<WrittenQuestion[]>(STORAGE_KEYS.WRITTEN_SUBMISSIONS, []);
    if (cached.length === 0) {
      this.getWrittenQuestionsFromSupabase(subjectCode);
    }
    return cached;
  }

  // =========================================================================
  // 7. CURRENT AFFAIRS, VIVA, CIRCULARS & ADMIN
  // =========================================================================

  getCurrentAffairs(): CurrentAffairItem[] {
    return this.getLocal<CurrentAffairItem[]>(STORAGE_KEYS.CURRENT_AFFAIRS, [
      {
        id: 'ca_01',
        titleBn: 'বাংলাদেশ অর্থনৈতিক সমীক্ষা ২০২৪: জিডিপি প্রবৃদ্ধি ও মাথাপিছু আয়',
        category: 'economy',
        sourceName: 'বাংলাদেশ অর্থনৈতিক সমীক্ষা',
        sourceTier: 1,
        publishedDate: '২০২৪-০৭-১৫',
        summaryBn: 'মাথাপিছু আয় ২,৭৮৪ মার্কিন ডলার; জিডিপি প্রবৃদ্ধি ৫.৮২%',
        facts: ['মাথাপিছু আয়: ২,৭৮৪ ডলার', 'জিডিপি প্রবৃদ্ধি: ৫.৮২%'],
        examRelevanceScore: 95,
        isVerified: true,
      }
    ]);
  }

  getVivaQuestions(): VivaQuestion[] {
    return [
      {
        id: 'viva_01',
        category: 'cadre',
        questionBn: 'নিজের সম্পর্কে সংক্ষেপে ইংরেজিতে বলুন এবং আপনি কেন প্রশাসন ক্যাডার পছন্দ করেছেন?',
        guidelinesBn: 'আত্মবিশ্বাস, প্রাতিষ্ঠানিক অভিজ্ঞতা ও জনসেবার নিষ্ঠা প্রকাশ করুন।',
        keywords: ['Introduction', 'Leadership', 'Public Service', 'Integrity'],
      }
    ];
  }

  getCirculars(): Circular[] {
    return this.getLocal<Circular[]>(STORAGE_KEYS.CIRCULARS, [
      {
        id: 'circ_01',
        organizationName: 'বাংলাদেশ সরকারি কর্ম কমিশন (BPSC)',
        postTitle: '৪৭তম বিসিএস পরীক্ষা ২০২৪ বিজ্ঞপ্তি',
        grade: 9,
        salaryScale: '২২,০০০ - ৫৩,০৬০ টাকা',
        minAge: 21,
        maxAge: 32,
        quotaMaxAge: 32,
        requiredDegrees: ['স্নাতক / সমমান'],
        applicationDeadline: '২০২৪-১২-৩১',
        officialPdfUrl: 'http://bpsc.teletalk.com.bd',
        applicationUrl: 'http://bpsc.teletalk.com.bd',
        isActive: true,
        isEligible: true,
      }
    ]);
  }

  async getIngestionImportLog(): Promise<any[]> {
    try {
      const { data } = await supabase.from('source_documents').select('*').order('created_at', { ascending: false });
      return data || [];
    } catch {
      return this.getLocal<any[]>(STORAGE_KEYS.INGESTION_LOG, []);
    }
  }

  // =========================================================================
  // 8. USER TELEMETRY & PERSISTENCE (SUPABASE + LOCAL SYNC)
  // =========================================================================

  private getAllLessonProgress(): Record<string, UserLessonProgress> {
    return this.getLocal<Record<string, UserLessonProgress>>(STORAGE_KEYS.LESSON_PROGRESS, {});
  }

  getLessonProgress(lessonId: string): UserLessonProgress | null {
    const all = this.getAllLessonProgress();
    return all[lessonId] || null;
  }

  saveLessonCompletion(lessonId: string, timeSpentSeconds: number): UserLessonProgress {
    const all = this.getAllLessonProgress();
    const existing = all[lessonId] || {
      lessonId,
      isCompleted: false,
      timeSpentSeconds: 0,
      isBookmarked: false,
      lastStudiedAt: new Date().toISOString(),
    };

    const updated: UserLessonProgress = {
      ...existing,
      isCompleted: true,
      completedAt: new Date().toISOString(),
      timeSpentSeconds: existing.timeSpentSeconds + timeSpentSeconds,
      lastStudiedAt: new Date().toISOString(),
    };

    all[lessonId] = updated;
    this.setLocal(STORAGE_KEYS.LESSON_PROGRESS, all);

    supabase.from('user_lesson_progress').upsert({
      user_id: 'candidate_primary',
      concept_id: lessonId,
      is_completed: true,
      completed_at: new Date().toISOString(),
      time_spent_seconds: updated.timeSpentSeconds,
      last_studied_at: new Date().toISOString(),
    }, { onConflict: 'user_id,concept_id' }).then(() => { }, () => { });

    const p = this.getProfile();
    this.updateProfile({ xp: p.xp + 50 });

    return updated;
  }

  toggleLessonBookmark(lessonId: string): boolean {
    const all = this.getAllLessonProgress();
    const existing = all[lessonId] || {
      lessonId,
      isCompleted: false,
      timeSpentSeconds: 0,
      isBookmarked: false,
      lastStudiedAt: new Date().toISOString(),
    };

    const nextState = !existing.isBookmarked;
    all[lessonId] = {
      ...existing,
      isBookmarked: nextState,
      lastStudiedAt: new Date().toISOString(),
    };
    this.setLocal(STORAGE_KEYS.LESSON_PROGRESS, all);

    supabase.from('user_lesson_progress').upsert({
      user_id: 'candidate_primary',
      concept_id: lessonId,
      is_bookmarked: nextState,
      last_studied_at: new Date().toISOString(),
    }, { onConflict: 'user_id,concept_id' }).then(() => { }, () => { });

    return nextState;
  }

  submitLessonQuiz(lessonId: string, score: number, total: number): UserLessonProgress {
    const all = this.getAllLessonProgress();
    const existing = all[lessonId] || {
      lessonId,
      isCompleted: false,
      timeSpentSeconds: 0,
      isBookmarked: false,
      lastStudiedAt: new Date().toISOString(),
    };

    const isPassed = (score / total) >= 0.6;
    const updated: UserLessonProgress = {
      ...existing,
      quizScore: Math.max(existing.quizScore || 0, score),
      quizTotal: total,
      isCompleted: isPassed ? true : existing.isCompleted,
      completedAt: isPassed ? new Date().toISOString() : existing.completedAt,
      lastStudiedAt: new Date().toISOString(),
    };

    all[lessonId] = updated;
    this.setLocal(STORAGE_KEYS.LESSON_PROGRESS, all);

    supabase.from('user_lesson_progress').upsert({
      user_id: 'candidate_primary',
      concept_id: lessonId,
      quiz_score: updated.quizScore,
      quiz_total: total,
      is_completed: updated.isCompleted,
      last_studied_at: new Date().toISOString(),
    }, { onConflict: 'user_id,concept_id' }).then(() => { }, () => { });

    const p = this.getProfile();
    this.updateProfile({ xp: p.xp + (score * 15) });

    return updated;
  }

  private getAllLessonNotes(): Record<string, UserLessonNote> {
    return this.getLocal<Record<string, UserLessonNote>>(STORAGE_KEYS.LESSON_NOTES, {});
  }

  getLessonNote(lessonId: string): UserLessonNote | null {
    const all = this.getAllLessonNotes();
    return all[lessonId] || null;
  }

  saveLessonNote(lessonId: string, content: string): UserLessonNote {
    const all = this.getAllLessonNotes();
    const now = new Date().toISOString();
    const existing = all[lessonId];

    const note: UserLessonNote = {
      id: existing?.id || `note_${Date.now()}`,
      lessonId,
      content,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    all[lessonId] = note;
    this.setLocal(STORAGE_KEYS.LESSON_NOTES, all);

    supabase.from('user_lesson_notes').upsert({
      user_id: 'candidate_primary',
      concept_id: lessonId,
      content,
      updated_at: now,
    }, { onConflict: 'user_id,concept_id' }).then(() => { }, () => { });

    return note;
  }

  getRecentTestResults(): TestResult[] {
    return this.getLocal<TestResult[]>(STORAGE_KEYS.TEST_RESULTS, []);
  }

  submitTestAttempt(params: {
    testTitle: string;
    testMode: any;
    answers: {
      questionId: string;
      selectedOptionKey: 'A' | 'B' | 'C' | 'D' | null;
      timeSpentSeconds: number;
      switchedOption: boolean;
      initialOptionKey?: 'A' | 'B' | 'C' | 'D';
    }[];
  }): TestResult {
    const allQuestions = this.getQuestions();
    const questionMap = new Map(allQuestions.map((q) => [q.id, q]));

    let correctCount = 0;
    let wrongCount = 0;
    let unansweredCount = 0;
    let totalTime = 0;

    const cognitiveBreakdown: Record<CognitiveErrorType, number> = {
      optimal: 0,
      knowledge_gap: 0,
      rushed_guess: 0,
      concept_confusion: 0,
      low_confidence_switch: 0,
      calculation_error: 0,
      misread_question: 0,
    };

    const evaluatedAnswers: UserAnswerRecord[] = params.answers.map((ans) => {
      const q = questionMap.get(ans.questionId);
      const isCorrect = q ? ans.selectedOptionKey === q.correctOptionKey : false;
      totalTime += ans.timeSpentSeconds;

      if (!ans.selectedOptionKey) {
        unansweredCount++;
        return {
          questionId: ans.questionId,
          selectedOptionKey: null,
          isCorrect: false,
          timeSpentSeconds: ans.timeSpentSeconds,
          switchedOption: false,
          cognitiveDiagnosis: 'knowledge_gap',
        };
      }

      if (isCorrect) {
        correctCount++;
        cognitiveBreakdown.optimal++;
        return {
          questionId: ans.questionId,
          selectedOptionKey: ans.selectedOptionKey,
          isCorrect: true,
          timeSpentSeconds: ans.timeSpentSeconds,
          switchedOption: ans.switchedOption,
          cognitiveDiagnosis: 'optimal',
        };
      } else {
        wrongCount++;
        const diag: CognitiveErrorType = ans.switchedOption
          ? 'low_confidence_switch'
          : ans.timeSpentSeconds < 15
            ? 'rushed_guess'
            : 'knowledge_gap';
        cognitiveBreakdown[diag]++;
        return {
          questionId: ans.questionId,
          selectedOptionKey: ans.selectedOptionKey,
          isCorrect: false,
          timeSpentSeconds: ans.timeSpentSeconds,
          switchedOption: ans.switchedOption,
          cognitiveDiagnosis: diag,
        };
      }
    });

    const totalQuestions = params.answers.length;
    const rawScore = correctCount;
    const negativePenalty = wrongCount * 0.5;
    const netScore = Math.max(0, rawScore - negativePenalty);
    const accuracyPercentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    const result: TestResult = {
      id: `res_${Date.now()}`,
      testTitle: params.testTitle,
      testMode: params.testMode,
      totalQuestions,
      attemptedCount: correctCount + wrongCount,
      correctCount,
      wrongCount,
      unansweredCount,
      rawScore,
      negativePenalty,
      netScore,
      accuracyPercentage,
      totalTimeSeconds: totalTime,
      avgTimePerQuestion: totalQuestions > 0 ? Math.round(totalTime / totalQuestions) : 0,
      percentile: Math.min(99, Math.max(50, Math.round(netScore * 4))),
      predictedRank: Math.max(1, Math.round(1000 - netScore * 8)),
      answers: evaluatedAnswers,
      cognitiveBreakdown,
      weakestConcepts: [],
      completedAt: new Date().toISOString(),
    };

    const recent = this.getRecentTestResults();
    recent.unshift(result);
    this.setLocal(STORAGE_KEYS.TEST_RESULTS, recent.slice(0, 30));

    supabase.from('user_quiz_attempts').insert({
      user_id: 'candidate_primary',
      test_title: params.testTitle,
      test_mode: String(params.testMode),
      total_questions: totalQuestions,
      correct_count: correctCount,
      wrong_count: wrongCount,
      unanswered_count: unansweredCount,
      raw_score: rawScore,
      negative_penalty: negativePenalty,
      net_score: netScore,
      accuracy_percentage: accuracyPercentage,
      total_time_seconds: totalTime,
      cognitive_breakdown: cognitiveBreakdown,
    }).then(() => { }, () => { });

    return result;
  }
}

export const dataService = new DataService();
