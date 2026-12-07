'use strict';
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// Parse .env
const ef = fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8');
const env = {};
for (const ln of ef.split('\n')) {
  const t = ln.trim();
  if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('=');
  if (i < 0) continue;
  env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
}

const SUPABASE_URL = env.VITE_SUPABASE_URL;
const SERVICE_KEY  = env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
});

const STATE_FILE = path.join(__dirname, '..', 'ingestion_data', 'ingestion_state.json');

// ---------------------------------------------------------------------------
// Subject mapping
// ---------------------------------------------------------------------------
const SUBJECT_MAP = [
  [/bangla/i, 'BANGLA'],
  [/bangladesh\s*affairs?/i, 'BD_AFFAIRS'],
  [/general\s*knowledge/i, 'BD_AFFAIRS'],
  [/general\s*english/i, 'ENGLISH'],
  [/^english$/i, 'ENGLISH'],
  [/math/i, 'MATH'],
  [/ict|computer|technology/i, 'ICT'],
  [/chemistry|physics|biology|science/i, 'SCIENCE'],
  [/geography|environment/i, 'GEOGRAPHY'],
  [/international\s*affairs?/i, 'INTL_AFFAIRS'],
  [/ethics|governance/i, 'ETHICS'],
  [/mental\s*ability/i, 'MENTAL_ABILITY'],
  [/job\s*recruit|government\s*job/i, 'BD_AFFAIRS'],
];

function mapSubjectCode(raw) {
  if (!raw) return 'BD_AFFAIRS';
  for (const seg of String(raw).split(/[,\/;]/)) {
    const s = seg.trim();
    for (const [p, c] of SUBJECT_MAP) {
      if (p.test(s)) return c;
    }
  }
  return 'BD_AFFAIRS';
}

function slugify(text, maxLen) {
  return String(text).toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').slice(0, maxLen || 60);
}

// ---------------------------------------------------------------------------
// Cached DB lookups
// ---------------------------------------------------------------------------
let _subjectCache = null;
async function getSubjectMap() {
  if (_subjectCache) return _subjectCache;
  const { data, error } = await supabase.from('subjects').select('id, code');
  if (error) throw new Error('Cannot load subjects: ' + error.message);
  _subjectCache = {};
  for (const r of data) _subjectCache[r.code] = r;
  return _subjectCache;
}

const _subtopicCache = {};
async function ensureSubtopic(subjectId, subjectCode) {
  if (_subtopicCache[subjectCode]) return _subtopicCache[subjectCode];

  // Find or create "Ingested Content" unit
  let { data: units } = await supabase.from('units').select('id').eq('subject_id', subjectId).eq('title_en', 'Ingested Content').limit(1);
  let unitId = units && units[0] ? units[0].id : null;
  if (!unitId) {
    const { data: ins, error } = await supabase.from('units')
      .insert({ subject_id: subjectId, title_en: 'Ingested Content', title_bn: 'আমদানিকৃত', order_index: 999 })
      .select('id').single();
    if (error) throw new Error('Unit insert failed: ' + error.message);
    unitId = ins.id;
  }

  // Find or create "Ingested Subtopic"
  let { data: sts } = await supabase.from('subtopics').select('id').eq('unit_id', unitId).eq('title_en', 'Ingested Subtopic').limit(1);
  let stId = sts && sts[0] ? sts[0].id : null;
  if (!stId) {
    const { data: ins, error } = await supabase.from('subtopics')
      .insert({ unit_id: unitId, title_en: 'Ingested Subtopic', title_bn: 'আমদানিকৃত টপিক', weight_percentage: 0, order_index: 999 })
      .select('id').single();
    if (error) throw new Error('Subtopic insert failed: ' + error.message);
    stId = ins.id;
  }

  _subtopicCache[subjectCode] = stId;
  return stId;
}

// ---------------------------------------------------------------------------
// Import one result file
// ---------------------------------------------------------------------------
async function importFile(sha256, filename, resultPath) {
  console.log('\n  Processing: ' + filename);
  const raw = fs.readFileSync(resultPath, 'utf8');
  const doc = JSON.parse(raw);
  const subjectMap = await getSubjectMap();

  // Determine document subject
  const classif = doc.classification || doc.document || {};
  const docSubjectRaw = classif.subject_name || classif.subject || classif.category || '';

  // Find/update source_documents by sha256
  let sourceDocId = null;
  const { data: srcRows } = await supabase.from('source_documents').select('id').eq('sha256', sha256).limit(1);
  if (srcRows && srcRows[0]) {
    sourceDocId = srcRows[0].id;
    await supabase.from('source_documents').update({ processing_status: 'completed' }).eq('id', sourceDocId);
    console.log('    Source doc: ' + sourceDocId.slice(0, 8) + '... (updated status)');
  } else {
    const { data: ins, error } = await supabase.from('source_documents')
      .insert({ sha256, original_filename: filename, processing_status: 'completed', extraction_method: 'ai_json', ocr_used: doc.ocr_used || false })
      .select('id').single();
    if (error) console.warn('    source_documents insert failed: ' + error.message);
    else { sourceDocId = ins.id; console.log('    Source doc created: ' + sourceDocId.slice(0, 8) + '...'); }
  }

  let cIns = 0, qIns = 0, wIns = 0, fIns = 0;
  const conceptTagToId = {};

  // ---- 1. CONCEPTS ----
  const concepts = doc.concepts || [];
  for (const c of concepts) {
    const cSubjCode = mapSubjectCode(c.subject || c.subject_name || docSubjectRaw);
    const subjRow = subjectMap[cSubjCode] || subjectMap['BD_AFFAIRS'];
    const subtopicId = await ensureSubtopic(subjRow.id, cSubjCode);
    const name = c.name || c.title || c.title_en || '';
    const tagCode = ('ING-' + sha256.slice(0, 8) + '-' + slugify(name, 40)).replace(/--+/g, '-').slice(0, 80);

    let { data: existing } = await supabase.from('concepts').select('id').eq('tag_code', tagCode).limit(1);
    let conceptId;
    if (existing && existing[0]) {
      conceptId = existing[0].id;
    } else {
      const payload = {
        tag_code: tagCode,
        subtopic_id: subtopicId,
        title_en: (name || 'Concept').slice(0, 255),
        title_bn: (c.name || c.title_bn || name || 'ধারণা').slice(0, 255),
        summary_explanation_bn: (c.description || c.summary || c.summary_explanation_bn || 'বিস্তারিত নেই।').slice(0, 2000),
        deep_dive_explanation_bn: (c.description || c.deep_dive_explanation_bn || '').slice(0, 5000) || null,
        key_facts: Array.isArray(c.key_facts) ? c.key_facts : [],
        bpsc_frequently_asked: true,
      };
      const { data: ins, error } = await supabase.from('concepts').insert(payload).select('id').single();
      if (error) { console.warn('    concept failed: ' + error.message.slice(0, 100)); continue; }
      conceptId = ins.id;
      cIns++;
    }
    conceptTagToId[name || tagCode] = conceptId;
  }
  console.log('    Concepts: ' + cIns + ' inserted / ' + concepts.length + ' total');

  // ---- 2. MCQs ----
  const mcqs = doc.mcqs || doc.questions || [];
  for (const mcq of mcqs) {
    const qRaw = mcq.question || mcq.question_text_bn || mcq.question_text || '';
    const opts  = mcq.options  || mcq.choices || [];
    if (!qRaw || opts.length < 2) continue;

    const subjCode = mapSubjectCode(mcq.subject || mcq.subject_name || docSubjectRaw);
    const subjRow  = subjectMap[subjCode] || subjectMap['BD_AFFAIRS'];
    const qText    = qRaw.slice(0, 2000);

    // Dedup
    let { data: existing } = await supabase.from('questions').select('id')
      .eq('question_text_bn', qText).eq('subject_id', subjRow.id).limit(1);
    let questionId;
    if (existing && existing[0]) {
      questionId = existing[0].id;
    } else {
      const payload = {
        subject_id: subjRow.id,
        question_text_bn: qText,
        explanation_bn: (mcq.explanation || mcq.explanation_bn || mcq.explanation_en || 'দেখুন সোর্স ডকুমেন্ট।').slice(0, 2000),
        difficulty: mcq.difficulty || 'medium',
        is_pyq: mcq.is_pyq || false,
        pyq_exam_type: mcq.pyq_exam_type || classif.specific_exam || null,
        target_job_category: mcq.target_job_category || 'BCS',
        status: 'verified',
        source_reference: filename.slice(0, 200),
        tags: [mcq.subject, mcq.topic, mcq.concept_tag].filter(Boolean),
      };
      const { data: ins, error } = await supabase.from('questions').insert(payload).select('id').single();
      if (error) { console.warn('    MCQ failed: ' + error.message.slice(0, 100)); continue; }
      questionId = ins.id;
      qIns++;
    }

    // Options
    const { data: existingOpts } = await supabase.from('options').select('id').eq('question_id', questionId).limit(1);
    if (!existingOpts || existingOpts.length === 0) {
      const correctText = (mcq.answer || mcq.correct_answer || '').trim();
      const keys = ['A', 'B', 'C', 'D'];
      const optRows = [];
      for (let i = 0; i < Math.min(opts.length, 4); i++) {
        const opt = opts[i];
        const optText = (typeof opt === 'object' ? (opt.text || opt.option_text_bn || '') : String(opt)).slice(0, 500);
        if (!optText) continue;
        const isCorrect = optText.trim() === correctText || (typeof opt === 'object' && opt.is_correct === true);
        optRows.push({
          question_id: questionId,
          option_key: keys[i],
          option_text_bn: optText,
          is_correct: isCorrect,
        });
      }
      if (optRows.length > 0) {
        const { error: optErr } = await supabase.from('options').insert(optRows);
        if (optErr) console.warn('    Options insert error:', optErr.message.slice(0, 80));
      }
    }
  }
  console.log('    MCQs: ' + qIns + ' inserted / ' + mcqs.length + ' total');

  // ---- 3. WRITTEN QUESTIONS ----
  const writtenQs = doc.written_questions || [];
  for (const wq of writtenQs) {
    const qText = wq.question || wq.question_bn || wq.title || '';
    if (!qText) continue;

    const subjCode = mapSubjectCode(wq.subject || wq.subject_name || docSubjectRaw);
    const subjRow  = subjectMap[subjCode] || subjectMap['BD_AFFAIRS'];
    const titleBn  = qText.slice(0, 300);
    const answer   = (wq.answer || wq.model_answer || wq.model_answer_bn || '—').slice(0, 5000);

    let { data: existing } = await supabase.from('written_questions').select('id')
      .eq('title_bn', titleBn).eq('subject_id', subjRow.id).limit(1);
    if (existing && existing[0]) continue;

    const { error } = await supabase.from('written_questions').insert({
      subject_id: subjRow.id,
      title_bn: titleBn,
      question_bn: qText,
      marks: wq.marks || 10,
      word_limit: wq.word_limit || 350,
      time_limit_minutes: wq.time_limit_minutes || 15,
      model_answer_bn: answer,
      required_keywords: Array.isArray(wq.required_keywords) ? wq.required_keywords : [],
    });
    if (error) { console.warn('    Written Q failed: ' + error.message.slice(0, 100)); continue; }
    wIns++;
  }
  console.log('    Written Qs: ' + wIns + ' inserted / ' + writtenQs.length + ' total');

  // ---- 4. FLASHCARDS ----
  const flashcards = doc.flashcards || [];
  const conceptIdValues = Object.values(conceptTagToId);
  for (const fc of flashcards) {
    const front = (fc.front || fc.front_bn || '').slice(0, 500);
    const back  = (fc.back  || fc.back_bn  || '').slice(0, 1000);
    if (!front || !back) continue;
    if (conceptIdValues.length === 0) continue;

    // Match concept by topic/tag
    let conceptId = conceptIdValues[0];
    const topicKey = (fc.topic || fc.concept_tag || fc.key_tag || '').toLowerCase().slice(0, 20);
    if (topicKey) {
      for (const [n, id] of Object.entries(conceptTagToId)) {
        if (n.toLowerCase().includes(topicKey) || topicKey.includes(n.toLowerCase().slice(0, 10))) {
          conceptId = id;
          break;
        }
      }
    }

    let { data: existing } = await supabase.from('flashcards').select('id')
      .eq('front_bn', front).eq('concept_id', conceptId).limit(1);
    if (existing && existing[0]) continue;

    const { error } = await supabase.from('flashcards').insert({
      concept_id: conceptId, front_bn: front, back_bn: back,
      key_tag: fc.key_tag || 'Term', source_reference: filename.slice(0, 200)
    });
    if (error) { console.warn('    Flashcard failed: ' + error.message.slice(0, 100)); continue; }
    fIns++;
  }
  console.log('    Flashcards: ' + fIns + ' inserted / ' + flashcards.length + ' total');

  return { cIns, qIns, wIns, fIns };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  console.log('='.repeat(60));
  console.log('BCSinsyt PDF Ingestion -> Supabase Importer v2');
  console.log('Target: ' + SUPABASE_URL);
  console.log('='.repeat(60));

  if (!fs.existsSync(STATE_FILE)) {
    console.error('ingestion_state.json not found: ' + STATE_FILE);
    process.exit(1);
  }

  const state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  const completed = Object.entries(state).filter(([, e]) => e.status === 'completed' && e.result_file);
  console.log('\nCompleted PDFs found: ' + completed.length);

  // Idempotency check: skip docs already imported (look for existing questions by source_reference)
  const importedShas = new Set();
  for (const [sha256, entry] of completed) {
    const { data } = await supabase.from('questions').select('id')
      .eq('source_reference', entry.filename).limit(1);
    if (data && data[0]) {
      importedShas.add(sha256);
      console.log('  Already imported: ' + entry.filename);
    }
  }

  let totalDocs = 0;
  const totals = { concepts: 0, questions: 0, written: 0, flashcards: 0 };

  for (const [sha256, entry] of completed) {
    if (importedShas.has(sha256)) { console.log('\n  SKIP: ' + entry.filename); continue; }
    if (!fs.existsSync(entry.result_file)) {
      console.warn('\n  SKIP (file missing): ' + entry.result_file);
      continue;
    }

    try {
      const counts = await importFile(sha256, entry.filename, entry.result_file);
      totalDocs++;
      totals.concepts   += counts.cIns;
      totals.questions  += counts.qIns;
      totals.written    += counts.wIns;
      totals.flashcards += counts.fIns;
    } catch (err) {
      console.error('  FAILED ' + entry.filename + ': ' + err.message);
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('IMPORT SUMMARY');
  console.log('='.repeat(60));
  console.log('Docs processed : ' + totalDocs);
  console.log('Docs skipped   : ' + (completed.length - totalDocs) + ' (already imported)');
  console.log('Concepts       : ' + totals.concepts);
  console.log('MCQs           : ' + totals.questions);
  console.log('Written Qs     : ' + totals.written);
  console.log('Flashcards     : ' + totals.flashcards);
  console.log('='.repeat(60));
}

main().catch(err => { console.error('Fatal:', err.message); process.exit(1); });