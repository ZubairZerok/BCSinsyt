'use strict';
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const ef = fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8');
const env = {};
for (const ln of ef.split('\n')) {
  const t = ln.trim();
  if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('=');
  if (i < 0) continue;
  env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
}

const supabase = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function deepAudit() {
  console.log('='.repeat(70));
  console.log('         BCSINSYT COMPLETE SAAS DATABASE AUDIT REPORT');
  console.log('='.repeat(70));

  // 1. Subjects & their hierarchical coverage
  const { data: subs } = await supabase.from('subjects').select('id, code, name_bn, total_marks').order('order_index');
  console.log('\n--- 1. SUBJECTS & HIERARCHY ---');
  for (const s of subs) {
    const { data: u } = await supabase.from('units').select('id, title_bn, title_en').eq('subject_id', s.id);
    const { data: q } = await supabase.from('questions').select('id, is_pyq').eq('subject_id', s.id);
    const { data: w } = await supabase.from('written_questions').select('id').eq('subject_id', s.id);
    const pyqs = (q || []).filter(item => item.is_pyq).length;
    console.log(`[${s.code.padEnd(14)}] ${s.name_bn.padEnd(32)} | Marks: ${String(s.total_marks).padEnd(2)} | Units: ${String((u||[]).length).padEnd(2)} | Qs: ${String((q||[]).length).padEnd(3)} (PYQs: ${pyqs}) | Written: ${(w||[]).length}`);
  }

  // 2. Units & Subtopics
  const { data: units } = await supabase.from('units').select('id, subject_id, title_bn, title_en');
  const { data: subtopics } = await supabase.from('subtopics').select('id, unit_id, title_bn, title_en');
  console.log(`\n--- 2. STRUCTURE: ${units.length} Units, ${subtopics.length} Subtopics ---`);

  // 3. Concepts & Textbook Lessons
  const { data: concepts } = await supabase.from('concepts').select('id, tag_code, title_bn, deep_dive_explanation_bn, key_facts, bpsc_frequently_asked');
  const withDeepDive = concepts.filter(c => c.deep_dive_explanation_bn && c.deep_dive_explanation_bn.length > 50);
  const withKeyFacts = concepts.filter(c => Array.isArray(c.key_facts) && c.key_facts.length > 0);
  const frequentlyAsked = concepts.filter(c => c.bpsc_frequently_asked);

  console.log('\n--- 3. CONCEPTS & DIGITAL TEXTBOOK CONTENT ---');
  console.log(`Total Concepts:                     ${concepts.length}`);
  console.log(`Rich Long-Form Lessons:             ${withDeepDive.length}`);
  console.log(`With Key Facts Tables/Arrays:       ${withKeyFacts.length}`);
  console.log(`BPSC High-Yield Frequently Asked:   ${frequentlyAsked.length}`);

  // 4. Questions & Options
  const { data: questions } = await supabase.from('questions').select('id, is_pyq, difficulty, status');
  const { data: options } = await supabase.from('options').select('id, is_correct');
  const correctOptions = options.filter(o => o.is_correct);

  console.log('\n--- 4. PRACTICE & QUESTION BANK ---');
  console.log(`Total Questions:                    ${questions.length}`);
  console.log(`Past Year PYQs:                     ${questions.filter(q => q.is_pyq).length}`);
  console.log(`Total MCQ Options:                  ${options.length}`);
  console.log(`Valid Correct Option Keys:          ${correctOptions.length}`);

  // 5. Flashcards & Spaced Repetition
  const { data: flashcards } = await supabase.from('flashcards').select('id, front_bn, back_bn, key_tag');
  console.log('\n--- 5. MEMORY FLASHCARDS ---');
  console.log(`Total Flashcards:                   ${flashcards.length}`);

  // 6. Written Questions Studio
  const { data: written } = await supabase.from('written_questions').select('id, title_bn, marks, model_answer_bn');
  console.log('\n--- 6. WRITTEN STUDIO QUESTIONS ---');
  console.log(`Total Written Questions:            ${written.length}`);
  console.log(`With Model Answers:                 ${written.filter(w => w.model_answer_bn).length}`);

  // 7. Source Documents Ingested
  const { data: docs } = await supabase.from('source_documents').select('id, original_filename, processing_status, page_count');
  console.log('\n--- 7. INGESTED SOURCE DOCUMENTS ---');
  console.log(`Total Documents Ingested:           ${docs.length}`);
  docs.forEach(d => console.log(`   ✓ ${d.original_filename} (${d.page_count} pages) - Status: ${d.processing_status}`));

  console.log('\n' + '='.repeat(70));
}

deepAudit().catch(console.error);
