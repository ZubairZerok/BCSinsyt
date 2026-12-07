# BCSinsyt: audit and rebuild

This audit covers the app as it was in the initial commit (`4e42c35`). Each issue below says what was wrong, why it mattered, and what changed. The rebuild is on branch `claude/relaxed-gates-zeo3d4`.

**Short version:** the backend was gone, so most screens either crashed or showed made-up numbers. Several core features (spaced repetition, exam timer, battles, AI grading) also had logic bugs under the UI. The app is now **local-first**. It ships with real content and keeps all learner data in the browser, with backup and restore. Every number it shows is computed from what the learner actually did. The UI is rebuilt as a white, lime-accented glass design that works on 360px phones up to desktop.

---

## 1. Critical: things that were broken or misleading

| # | Issue | Evidence (original code) | Impact | Fix |
|---|---|---|---|---|
| 1 | **Backend is dead.** The Supabase project URL no longer resolves (DNS failure), but the client relied on it for curriculum, questions, results and profile. | `src/lib/config.ts`, `src/lib/supabase.ts`, `src/services/dataService.ts` | `/learn` was stuck on a loading spinner, network errors filled the console, and saves were silently lost. | Removed Supabase from the client. Content is bundled, and learner data lives in one versioned localStorage store (`src/lib/store.ts`). |
| 2 | **Hardcoded Supabase URL + anon JWT** in source. | `src/lib/config.ts:3`, `src/lib/supabase.ts:3` | Credentials were committed to the repo. | Deleted from the code. ⚠️ The key **still exists in git history** (commit `4e42c35`). The project is unreachable now, but if it is ever restored, rotate the keys. |
| 3 | **Fake identity and fake stats shown as real.** A hardcoded user "Zubair Hasan" with an Unsplash photo, 14-day streak, 3450 XP, ELO 1485 and readiness 74. Percentile was `clamp(netScore×4, 50, 99)`, so nobody could score below the 50th percentile. | `src/services/dataService.ts:45-56`, `:1174`; `src/data/mockData.ts:18` | Every learner saw someone else's progress. The "insights" told them nothing about themselves. | Removed all of it. Onboarding asks for name, batch, cadre, stage and goal. Streak, XP, accuracy, readiness and expected score are all computed from real activity (`src/services/stats.ts`). A new user sees zeros and a "take the diagnostic" prompt, not fiction. |
| 4 | **Fabricated "syllabus intelligence"** (percentages, ranks, "trend" claims) that matched no data. | `src/data/curriculumData.ts:718` (`GLOBAL_SYLLABUS_INTELLIGENCE`) | Learners would plan their study around invented numbers. | Deleted. Insights now come from the repo's own question analysis (`BCS_Question_Analysis/data`), compiled by `scripts/build_topic_intel.cjs` into `src/data/topicIntel.generated.ts`: per-topic question counts across 10 exams, trend, tier and projection. |
| 5 | **Wrong marks distribution.** Subjects used the pre-50th BCS split (e.g. Bangla 35, English 35, BD Affairs 30, International 20). | `src/data/mockData.ts:75-219` | Weighted tests and score projections were weighted wrong for the current syllabus. | Marks come from the analysis data, with both the current and legacy split kept (`Subject.marks` / `legacyMarks`). The Insights page shows the change per subject. |
| 6 | **`/written` crashed to a blank page.** | old `features/written/WrittenStudio.tsx` | A whole feature was unusable. | Rebuilt (`features/written/WrittenPage.tsx`) with 5 real prompts, a timer, live word target, keyword hints, autosaved drafts, a model answer, history and an honest rubric score. |
| 7 | **Exam auto-submit graded an empty sheet.** The countdown `setInterval` ran with `[]` deps, so the stale `handleSubmit` (with the initial, empty selections) was called from inside a state updater when time ran out. | `src/features/practice/ExamRunner.tsx:66-78` | Running out of time marked every answer as unanswered. | New runner keeps a deadline timestamp (`endsAt`) and reads live state at submit. It survives reloads, and closing the tab mid-exam lets you resume. |
| 8 | **Spaced repetition called with arguments in the wrong order.** `calculateSM2(rating, ease, interval, reps)` was called as `(rating, reps, ease, interval)`. | `src/lib/sm2.ts:18` vs `src/services/dataService.ts:783` | Ease, interval and repetitions were scrambled, so review dates were meaningless. | `schedule(prevState, rating)` takes the whole card state, so the order can't be swapped. Anki-style 4 buttons: Again re-shows the card in 10 minutes, and Hard < Good < Easy at every stage (checked by a script). New cards are limited per day. |
| 9 | **AI grading used a retired model, put the API key in the URL, and fell back to random "AI" scores** when the call failed. | `src/services/aiService.ts:60,141,261,352` (`gemini-1.5-flash`, `?key=`) | It failed in production, could leak the key in logs, and showed fake feedback presented as AI. | The new evaluator (`src/services/evaluator.ts`) uses a transparent rubric by default (key concepts 40%, structure 25%, length 20%, evidence 15%). Optional Gemini (`VITE_GEMINI_API_KEY`, default `gemini-2.5-flash`) sends the key in a header and returns JSON. Every result is labelled **"রুব্রিক"** or **"AI"**, so learners know which one graded them. |
| 10 | **Quiz battle was a coin flip.** The opponent got +20 points 65% of the time whatever happened, and the timer closure was stale. | `src/features/battles/QuizBattleArena.tsx:44-66` | There was no real competition and no ELO. | Three bots with set accuracy and answer speed. Points are 10 plus a speed bonus. Shows when the bot answered and what it picked. Proper ELO (K=32). Results update question stats and activity. |

## 2. Functional bugs and gaps

- **Lesson routes:** deep links in several shapes (`/learn/:s/:unit/:sub/:lesson`, `/learn/lesson/:slug`) went nowhere. They now redirect to the single canonical `/learn/:subject/:slug`.
- **Bengali text matching:** keyword checks used `\b`, which only understands ASCII letters, so Bengali keywords never matched. The new checks use Unicode-aware lookarounds, NFC normalisation, ZWJ/ZWNJ stripping and Bengali→Latin digits.
- **Nothing persisted reliably:** progress, notes and results were spread across ad-hoc localStorage keys with no versioning. Now there is one versioned store with migration from the old keys (`bcsinsyt_lesson_progress`, `bcsinsyt_lesson_notes`, `bcsinsyt_test_results`). It syncs across tabs, flushes on tab hide, and warns if storage is full.
- **Study time was never measured.** A new activity tracker logs a minute only when the tab is visible *and* the learner interacted in that minute.
- **Studio bulk import parser** broke on common formats. It now handles `ক) খ) গ) ঘ)`, `A) B)`, `(a)`, Bengali and Latin numbering, `উত্তর:/Answer:` given as a letter or as the full option text, and multi-line explanations. It shows a live preview with per-block errors.
- **Unverified past-paper batch labels** in lesson content: practice questions are labelled "বিসিএস-ধাঁচের অনুশীলন প্রশ্ন" ("BCS-style practice question") rather than claiming a specific exam batch.
- **Current affairs were undated and not editable.** Items now have dates. A notice appears when the newest item is over 45 days old. Learners can add their own items, save them, and turn any item into a flashcard.
- **No data ownership:** JSON backup export/import and a full reset (with confirmation) are on the Profile page.

## 3. UI and UX

- **New design system:** white background, frosted-glass surfaces, lime/green accents, Hind Siliguri + Inter fonts, and shared components (`components/ui/*`).
- **Mobile first:** a floating bottom nav plus a "More" sheet, bottom sheets for dialogs, safe-area insets for notched phones, and large touch targets. Verified to have **zero horizontal overflow on every route at 360px and 390px**. A real overflow bug (CSS grid columns growing with long text) was found by this check and fixed.
- **Focus modes:** the exam and battle screens hide navigation. Exams support keyboard (1–4/A–D, ←/→, F to flag) and swipe.
- **Command palette** (Ctrl/Cmd+K or `/`) searches pages, subjects, lessons, topics, questions and news.
- **Bengali throughout,** with Bengali digits everywhere numbers appear in Bengali text.
- **Accessibility:** skip link, focus-trapped sheets, `aria` roles on radios, tabs and progress bars, and support for both the system's and the in-app "reduce motion" settings (which also turn off confetti).

## 4. Verification

All of these were run in a real browser (Chromium via Playwright) against the dev server:

- **Route sweep at 390×844, 360px and 1280×800:** 18 routes. No console errors, no page errors, no horizontal overflow. 404 and legacy redirects work.
- **End-to-end flows, 23/23 passing:** onboarding → profile saved; quick quiz (10 questions) → result, question stats and activity recorded; exam survives a reload with its answers, then resume card; revision session updates card states; written answer evaluated; viva (typed) evaluated; full 10-round battle → ELO updated; bulk import (Bengali + English) → correct answers parsed → quiz from own questions; circular tracker add; news → flashcard; command palette → lesson; lesson completion; home shows recent result; backup export → reset → import restores everything.
- **Rubric sanity check:** model answers score 70–90%, filler text scores about 3%.
- `tsc --noEmit` is clean, and `vite build` succeeds. The bundle is split into vendor, icons, content and per-route chunks.

## 5. Known limits and follow-ups

- **Content volume:** 187 MCQs, 37 flashcards, 4 full lessons, 5 written prompts and 13 viva prompts ship with the app. Learners can add more in Studio, but the bundled bank needs to grow for serious prelim practice.
- **Current affairs go stale.** The digest needs regular updates. The UI warns when it is old.
- **Voice input in Viva** uses the browser's Web Speech API (Chrome/Edge). Other browsers fall back to typing.
- **No cloud sync:** data stays on the device unless the learner exports it. A backend can be added later behind the same store interface.
- Tooling scripts at the repo root (`ai_organize_pdfs.cjs`, `scripts/import_ingestion.cjs`, …) still depend on `@supabase/supabase-js`, `@google/genai`, `pdfjs-dist` and `pg`. They are not used by the web app, which no longer imports them.

## 6. Running it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
```

Optional AI grading: copy `.env.example` to `.env.local` and set `VITE_GEMINI_API_KEY`. Note that any `VITE_` variable is bundled into the client, so use a restricted key or a proxy for production.

Deep links need an SPA fallback on the host. This is included for Netlify (`public/_redirects`) and Vercel (`vercel.json`).
