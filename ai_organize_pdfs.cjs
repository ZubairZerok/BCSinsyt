/*
======================================================================
BCSinsyt — FULL AI PDF INGESTION PIPELINE
======================================================================

WHAT THIS SCRIPT DOES

1. Scans D:\BCSinsyt\my_pdfs
2. Processes ONLY TEST_LIMIT PDFs
3. Extracts native PDF text using Poppler
4. NEVER performs OCR
5. Skips PDFs that require OCR
6. Sends ONLY readable PDFs to OpenRouter
7. Uses OpenRouter free router
8. Extracts:
   - classification
   - MCQs
   - written questions
   - concepts
   - flashcards
9. Creates semantic chunks
10. Attempts vector embedding
11. Saves local JSON results
12. Uploads PDF to Supabase Storage
13. Inserts structured data into Supabase
14. Moves successfully processed PDFs into organized folders
15. Never spends an AI request on OCR PDFs
16. Can resume without re-processing successful PDFs

======================================================================
*/

require("dotenv").config();

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execFile } = require("child_process");
const { promisify } = require("util");

const execFileAsync = promisify(execFile);

/* -------------------------------------------------------------------
   CONFIG
------------------------------------------------------------------- */

const ROOT = "D:\\BCSinsyt";
const PDF_ROOT = path.join(ROOT, "my_pdfs");

const TEST_LIMIT = 600;

// IMPORTANT:
// Use OpenRouter's free router.
// Do NOT hard-code Gemini here.
const GEMINI_MODEL =
    process.env.GEMINI_MODEL || "gemini-3.5-flash";

const GEMINI_API_KEY =
    process.env.VITE_GEMINI_API_KEY;

const SUPABASE_URL =
    process.env.VITE_SUPABASE_URL;

const SUPABASE_ANON_KEY =
    process.env.VITE_SUPABASE_ANON_KEY;

const SUPABASE_BUCKET =
    process.env.SUPABASE_BUCKET || "resource-pdfs";

/*
   We deliberately DO NOT use Gemini OCR.

   OCR_REQUIRED PDFs are skipped.
*/

const MIN_TEXT_CHARS = 800;

const MAX_AI_TEXT_CHARS = 120000;

const CHUNK_SIZE = 1800;

const CHUNK_OVERLAP = 250;

const MAX_FLASHCARDS = 30;

const MAX_MCQS = 100;

const MAX_WRITTEN = 50;

const MAX_CONCEPTS = 80;

/*
   If true, successfully processed PDFs are moved.
   During the first test you can leave this false.
*/
const MOVE_FILES = false;

/*
   If true, uploads processed PDFs to Supabase Storage.
*/
const UPLOAD_STORAGE = true;

/*
   If true, structured data is inserted into Supabase.
*/
const WRITE_SUPABASE = true;

/*
   Embeddings are deliberately OFF by default because your current
   OpenRouter free setup is for LLM processing, not guaranteed
   embedding access.

   Set:
   ENABLE_EMBEDDINGS=true

   only after your Supabase vector schema is confirmed.
*/
const ENABLE_EMBEDDINGS =
    String(process.env.ENABLE_EMBEDDINGS || "false")
        .toLowerCase() === "true";

/*
   Supabase vector dimension.

   Change this ONLY if your pgvector column uses another dimension.
*/
const EMBEDDING_DIMENSIONS =
    Number(process.env.EMBEDDING_DIMENSIONS || 768);


/* -------------------------------------------------------------------
   OUTPUT FILES
------------------------------------------------------------------- */

const DATA_DIR = path.join(ROOT, "ingestion_data");

const RESULTS_DIR =
    path.join(DATA_DIR, "results");

const CHUNKS_DIR =
    path.join(DATA_DIR, "chunks");

const STATE_FILE =
    path.join(DATA_DIR, "ingestion_state.json");

const LOG_FILE =
    path.join(DATA_DIR, "ingestion_log.json");

const SUMMARY_FILE =
    path.join(DATA_DIR, "ingestion_summary.json");


/* -------------------------------------------------------------------
   CREATE DIRECTORIES
------------------------------------------------------------------- */

for (const dir of [
    DATA_DIR,
    RESULTS_DIR,
    CHUNKS_DIR
]) {
    fs.mkdirSync(dir, { recursive: true });
}


/* -------------------------------------------------------------------
   STATE
------------------------------------------------------------------- */

function loadState() {

    if (!fs.existsSync(STATE_FILE)) {
        return {};
    }

    try {
        return JSON.parse(
            fs.readFileSync(
                STATE_FILE,
                "utf8"
            )
        );
    } catch {
        return {};
    }
}

function saveState(state) {

    fs.writeFileSync(
        STATE_FILE,
        JSON.stringify(
            state,
            null,
            2
        ),
        "utf8"
    );
}

const state = loadState();


/* -------------------------------------------------------------------
   HELPERS
------------------------------------------------------------------- */

function sleep(ms) {
    return new Promise(resolve =>
        setTimeout(resolve, ms)
    );
}

function sha256(filePath) {

    return new Promise((resolve, reject) => {

        const hash =
            crypto.createHash("sha256");

        const stream =
            fs.createReadStream(filePath);

        stream.on(
            "data",
            data => hash.update(data)
        );

        stream.on(
            "end",
            () => resolve(hash.digest("hex"))
        );

        stream.on(
            "error",
            reject
        );
    });
}

function safeName(value) {

    return String(value || "")
        .replace(/[<>:"/\\|?*]/g, "_")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 150);
}

function cleanText(text) {

    return String(text || "")
        .replace(/\r/g, "")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}


/* -------------------------------------------------------------------
   FIND PDF FILES
------------------------------------------------------------------- */

function getPDFs(dir) {

    let results = [];

    const entries =
        fs.readdirSync(
            dir,
            { withFileTypes: true }
        );

    for (const entry of entries) {

        const full =
            path.join(
                dir,
                entry.name
            );

        if (entry.isDirectory()) {

            results.push(
                ...getPDFs(full)
            );

        } else if (
            entry.isFile() &&
            entry.name
                .toLowerCase()
                .endsWith(".pdf")
        ) {

            results.push(full);
        }
    }

    return results;
}


/* -------------------------------------------------------------------
   POPPLER
------------------------------------------------------------------- */

async function findPoppler() {

    const candidates = [

        "pdftotext",

        "C:\\Users\\zubai\\AppData\\Local\\Microsoft\\WinGet\\Packages\\oschwartz10612.Poppler_Microsoft.Winget.Source_8wekyb3d8bbwe\\poppler-25.07.0\\Library\\bin\\pdftotext.exe"

    ];

    for (const candidate of candidates) {

        try {

            await execFileAsync(
                candidate,
                ["-v"]
            );

            return candidate;

        } catch { }
    }

    throw new Error(
        "Poppler pdftotext was not found. Restart PowerShell after installing Poppler."
    );
}


/* -------------------------------------------------------------------
   PDF INFO
------------------------------------------------------------------- */

async function pdfInfo(filePath) {

    try {

        const { stdout, stderr } =
            await execFileAsync(
                "pdfinfo",
                [filePath]
            );

        const output =
            `${stdout}\n${stderr}`;

        const pageMatch =
            output.match(
                /Pages:\s+(\d+)/i
            );

        return {
            pages:
                pageMatch
                    ? Number(pageMatch[1])
                    : null
        };

    } catch {

        return {
            pages: null
        };
    }
}


/* -------------------------------------------------------------------
   NATIVE TEXT EXTRACTION
------------------------------------------------------------------- */

async function extractNativeText(
    filePath,
    pdftotextPath
) {

    const tempFile =
        path.join(
            DATA_DIR,
            `extract_${Date.now()}_${Math.random()
                .toString(36)
                .slice(2)}.txt`
        );

    try {

        await execFileAsync(
            pdftotextPath,
            [
                "-layout",
                "-enc",
                "UTF-8",
                filePath,
                tempFile
            ],
            {
                maxBuffer:
                    100 * 1024 * 1024
            }
        );

        if (!fs.existsSync(tempFile)) {

            return {
                ok: false,
                reason: "NO_OUTPUT",
                text: ""
            };
        }

        const text =
            cleanText(
                fs.readFileSync(
                    tempFile,
                    "utf8"
                )
            );

        fs.unlinkSync(tempFile);

        if (
            text.length <
            MIN_TEXT_CHARS
        ) {

            return {
                ok: false,
                reason: "OCR_REQUIRED",
                text
            };
        }

        return {
            ok: true,
            reason: null,
            text
        };

    } catch (error) {

        try {

            if (
                fs.existsSync(tempFile)
            ) {
                fs.unlinkSync(tempFile);
            }

        } catch { }

        return {
            ok: false,
            reason: "PDF_TEXT_EXTRACTION_ERROR",
            text: "",
            error:
                error.message
        };
    }
}


/* -------------------------------------------------------------------
   TEXT TRUNCATION
------------------------------------------------------------------- */

function prepareAIText(text) {

    if (
        text.length <=
        MAX_AI_TEXT_CHARS
    ) {

        return text;
    }

    const beginning =
        text.slice(
            0,
            MAX_AI_TEXT_CHARS * 0.65
        );

    const ending =
        text.slice(
            -MAX_AI_TEXT_CHARS * 0.35
        );

    return `
[BEGINNING OF DOCUMENT]

${beginning}

[...MIDDLE OF VERY LONG DOCUMENT OMITTED FOR TOKEN CONTROL...]

[END OF DOCUMENT]

${ending}
`;
}


/* -------------------------------------------------------------------
   OPENROUTER
------------------------------------------------------------------- */

async function callGemini(prompt) {
    if (!GEMINI_API_KEY) {
        throw new Error(
            "VITE_GEMINI_API_KEY missing in .env"
        );
    }

    const url =
        `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

    const response = await fetch(url, {
        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({
            systemInstruction: {
                parts: [
                    {
                        text: `
You are the data extraction engine for BCSinsyt.

The documents are Bangladesh competitive-examination materials.

The content may contain:
- Bangla
- English
- Bangla-English mixed text
- BCS questions
- government job questions
- MCQs
- written questions
- mathematics
- grammar
- literature
- Bangladesh affairs
- international affairs
- science
- ICT
- geography
- current affairs
- job preparation notes

Preserve Bangla exactly where possible.

Do NOT invent information.

Return ONLY valid JSON.
Do not use markdown fences.
Do not add commentary outside JSON.
`
                    }
                ]
            },

            contents: [
                {
                    role: "user",
                    parts: [
                        {
                            text: prompt
                        }
                    ]
                }
            ],

            generationConfig: {
                temperature: 0.1,
                responseMimeType: "application/json"
            }
        })
    });

    const raw = await response.text();

    if (!response.ok) {
        throw new Error(
            `Gemini ${response.status}: ${raw}`
        );
    }

    let data;

    try {
        data = JSON.parse(raw);
    } catch {
        throw new Error(
            "Gemini returned a non-JSON HTTP response."
        );
    }

    const content =
        data?.candidates?.[0]?.content?.parts
            ?.map(part => part.text || "")
            .join("")
            .trim();

    if (!content) {
        throw new Error(
            "Gemini returned no content."
        );
    }

    return content;
}


/* -------------------------------------------------------------------
   JSON EXTRACTION
------------------------------------------------------------------- */

function parseJSON(text) {

    let cleaned =
        String(text || "")
            .trim();

    cleaned =
        cleaned
            .replace(/^```json/i, "")
            .replace(/^```/i, "")
            .replace(/```$/i, "")
            .trim();

    try {

        return JSON.parse(cleaned);

    } catch { }

    const first =
        cleaned.indexOf("{");

    const last =
        cleaned.lastIndexOf("}");

    if (
        first >= 0 &&
        last > first
    ) {

        const candidate =
            cleaned.slice(
                first,
                last + 1
            );

        try {

            return JSON.parse(
                candidate
            );

        } catch { }
    }

    throw new Error(
        "AI returned invalid JSON."
    );
}


/* -------------------------------------------------------------------
   AI PROMPT
------------------------------------------------------------------- */

function buildPrompt(
    filename,
    text
) {

    return `
Analyze this Bangladesh competitive-exam PDF.

FILE:
${filename}

DOCUMENT TEXT:
${prepareAIText(text)}

Return exactly this JSON structure:

{
  "classification": {
    "exam": "",
    "specific_exam": "",
    "subject": "",
    "topic": "",
    "document_type": "",
    "confidence": 0,
    "folder": "",
    "reason": ""
  },

  "mcqs": [
    {
      "question": "",
      "options": ["", "", "", ""],
      "answer": "",
      "explanation": "",
      "subject": "",
      "topic": ""
    }
  ],

  "written_questions": [
    {
      "question": "",
      "answer": "",
      "subject": "",
      "topic": ""
    }
  ],

  "concepts": [
    {
      "name": "",
      "description": "",
      "subject": "",
      "topic": ""
    }
  ],

  "flashcards": [
    {
      "front": "",
      "back": "",
      "subject": "",
      "topic": ""
    }
  ]
}

RULES:

1. Extract actual information from the document.
2. Do not invent questions.
3. Do not invent answers.
4. Preserve Bangla wording where appropriate.
5. If the document contains MCQs, extract them.
6. If it contains written questions, extract them.
7. If it contains explanations or study notes, extract useful concepts.
8. Generate flashcards ONLY from information actually present in the document.
9. If a category does not exist, return [].
10. Keep duplicate questions out.
11. Keep explanations concise but useful.
12. Classification folder should be specific.
13. Confidence must be between 0 and 100.
14. Return valid JSON only.

Extraction limits:

MCQs: maximum ${MAX_MCQS}
Written questions: maximum ${MAX_WRITTEN}
Concepts: maximum ${MAX_CONCEPTS}
Flashcards: maximum ${MAX_FLASHCARDS}
`;
}


/* -------------------------------------------------------------------
   SEMANTIC CHUNKING
------------------------------------------------------------------- */

function createChunks(
    text
) {

    const paragraphs =
        text
            .split(/\n{2,}/)
            .map(x => x.trim())
            .filter(Boolean);

    const chunks = [];

    let current = "";

    for (
        const paragraph
        of paragraphs
    ) {

        if (
            current.length +
            paragraph.length +
            2 <=
            CHUNK_SIZE
        ) {

            current +=
                (current
                    ? "\n\n"
                    : "") +
                paragraph;

        } else {

            if (current) {

                chunks.push(
                    current
                );
            }

            const overlap =
                current.slice(
                    -CHUNK_OVERLAP
                );

            current =
                overlap +
                (overlap
                    ? "\n\n"
                    : "") +
                paragraph;
        }
    }

    if (current) {

        chunks.push(current);
    }

    return chunks.map(
        (text, index) => ({
            index,
            text
        })
    );
}


/* -------------------------------------------------------------------
   EMBEDDINGS
------------------------------------------------------------------- */

async function createEmbedding(
    text
) {

    /*
       This function is intentionally isolated.

       Your current free OpenRouter setup is being used for
       generation. If ENABLE_EMBEDDINGS=false, no embedding
       API request is made.
    */

    if (!ENABLE_EMBEDDINGS) {

        return null;
    }

    /*
       IMPORTANT:
       Do not pretend OpenRouter/free provides embeddings.

       Put your actual embedding provider here once configured.
    */

    throw new Error(
        "Embeddings are enabled but no embedding provider is configured."
    );
}


/* -------------------------------------------------------------------
   SUPABASE REST
------------------------------------------------------------------- */

async function supabaseRequest(
    endpoint,
    method,
    body,
    headers = {}
) {

    if (
        !SUPABASE_URL ||
        !SUPABASE_ANON_KEY
    ) {

        throw new Error(
            "Supabase environment variables are missing."
        );
    }

    const response =
        await fetch(
            `${SUPABASE_URL}${endpoint}`,
            {
                method,

                headers: {

                    "apikey":
                        SUPABASE_ANON_KEY,

                    "Authorization":
                        `Bearer ${SUPABASE_ANON_KEY}`,

                    "Content-Type":
                        "application/json",

                    ...headers
                },

                body:
                    body === undefined
                        ? undefined
                        : JSON.stringify(body)
            }
        );

    const text =
        await response.text();

    if (!response.ok) {

        throw new Error(
            `Supabase ${response.status}: ${text}`
        );
    }

    if (!text) {

        return null;
    }

    try {

        return JSON.parse(text);

    } catch {

        return text;
    }
}


/* -------------------------------------------------------------------
   SUPABASE STORAGE
------------------------------------------------------------------- */

async function uploadToSupabaseStorage(
    filePath,
    sha
) {

    if (!UPLOAD_STORAGE) {

        return null;
    }

    const filename =
        path.basename(filePath);

    const storagePath =
        `${sha}/${filename}`;

    const fileBuffer =
        fs.readFileSync(filePath);

    const response =
        await fetch(
            `${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}/${encodeURIComponent(storagePath)}`,
            {
                method: "POST",

                headers: {

                    "Authorization":
                        `Bearer ${SUPABASE_ANON_KEY}`,

                    "apikey":
                        SUPABASE_ANON_KEY,

                    "Content-Type":
                        "application/pdf",

                    "x-upsert":
                        "true"
                },

                body: fileBuffer
            }
        );

    const text =
        await response.text();

    if (!response.ok) {

        throw new Error(
            `Storage ${response.status}: ${text}`
        );
    }

    return storagePath;
}


/* -------------------------------------------------------------------
   DATABASE WRITES
------------------------------------------------------------------- */

/*
   These functions use conventional table names.

   Your Supabase project MUST contain these tables:

   bcs_documents
   bcs_mcqs
   bcs_written_questions
   bcs_concepts
   bcs_flashcards
   bcs_chunks

   If your existing schema uses different names,
   change only these table constants.
*/

const TABLES = {

    documents:
        "bcs_documents",

    mcqs:
        "bcs_mcqs",

    written:
        "bcs_written_questions",

    concepts:
        "bcs_concepts",

    flashcards:
        "bcs_flashcards",

    chunks:
        "bcs_chunks"
};


async function insertDocument(
    document
) {

    if (!WRITE_SUPABASE) {

        return null;
    }

    const result =
        await supabaseRequest(
            `/rest/v1/${TABLES.documents}`,
            "POST",
            document,
            {
                "Prefer":
                    "resolution=merge-duplicates,return=representation"
            }
        );

    if (
        Array.isArray(result) &&
        result[0]
    ) {

        return result[0];
    }

    return result;
}


async function insertRows(
    table,
    rows
) {

    if (
        !WRITE_SUPABASE ||
        !rows.length
    ) {

        return;
    }

    await supabaseRequest(
        `/rest/v1/${table}`,
        "POST",
        rows
    );
}


/* -------------------------------------------------------------------
   ORGANIZATION FOLDER
------------------------------------------------------------------- */

function getOrganizationFolder(
    classification
) {

    const folder =
        classification?.folder;

    if (
        folder &&
        typeof folder === "string"
    ) {

        return folder
            .replace(/\.\./g, "")
            .replace(/^[/\\]+/, "")
            .replace(/[<>:"|?*]/g, "_");
    }

    return "90_REVIEW_REQUIRED";
}


/* -------------------------------------------------------------------
   MOVE FILE
------------------------------------------------------------------- */

function moveFile(
    filePath,
    folder
) {

    const destinationFolder =
        path.join(
            PDF_ROOT,
            folder
        );

    fs.mkdirSync(
        destinationFolder,
        {
            recursive: true
        }
    );

    const destination =
        path.join(
            destinationFolder,
            path.basename(filePath)
        );

    if (
        path.resolve(filePath) ===
        path.resolve(destination)
    ) {

        return destination;
    }

    fs.renameSync(
        filePath,
        destination
    );

    return destination;
}


/* -------------------------------------------------------------------
   PROCESS ONE PDF
------------------------------------------------------------------- */

async function processPDF(
    filePath,
    pdftotextPath
) {

    const filename =
        path.basename(filePath);

    console.log(
        `\n${"-".repeat(70)}`
    );

    console.log(
        filename
    );

    console.log(
        `${"-".repeat(70)}`
    );

    const stat =
        fs.statSync(filePath);

    const sha =
        await sha256(filePath);

    console.log(
        `Size: ${(
            stat.size /
            1024 /
            1024
        ).toFixed(2)} MB`
    );

    console.log(
        `SHA256: ${sha.slice(0, 20)}...`
    );

    /*
       RESUME CHECK
    */

    if (
        state[sha]?.status ===
        "completed"
    ) {

        console.log(
            "Already completed — SKIPPING."
        );

        return {
            status: "already_completed",
            sha
        };
    }

    /*
       PDF INFO
    */

    const info =
        await pdfInfo(filePath);

    console.log(
        `Pages: ${info.pages ?? "unknown"}`
    );

    /*
       NATIVE TEXT ONLY
    */

    console.log(
        "Extracting native PDF text..."
    );

    const extraction =
        await extractNativeText(
            filePath,
            pdftotextPath
        );

    /*
       OCR REQUIRED
    */

    if (
        extraction.reason ===
        "OCR_REQUIRED"
    ) {

        console.log(
            `SKIPPED: OCR required.`
        );

        state[sha] = {

            filename,

            status:
                "ocr_required",

            reason:
                "Insufficient native PDF text",

            updated_at:
                new Date().toISOString()
        };

        saveState(state);

        return {
            status:
                "ocr_required",
            sha
        };
    }

    /*
       BROKEN PDF
    */

    if (!extraction.ok) {

        console.log(
            `SKIPPED: ${extraction.reason}`
        );

        state[sha] = {

            filename,

            status:
                "pdf_error",

            reason:
                extraction.reason,

            error:
                extraction.error || null,

            updated_at:
                new Date().toISOString()
        };

        saveState(state);

        return {
            status:
                "pdf_error",
            sha
        };
    }

    const text =
        extraction.text;

    console.log(
        `Native text characters: ${text.length}`
    );

    console.log(
        "OCR: NO"
    );

    /*
       ONE AI REQUEST PER PDF
    */

    console.log(
        `Sending ONE Gemini request...`
    );

    let ai;

    try {

        const response =
            await callGemini(
                buildPrompt(
                    filename,
                    text
                )
            );

        ai =
            parseJSON(response);

    } catch (error) {

        console.log(
            `AI FAILED: ${error.message}`
        );

        state[sha] = {

            filename,

            status:
                "ai_failed",

            error:
                error.message,

            updated_at:
                new Date().toISOString()
        };

        saveState(state);

        return {
            status:
                "ai_failed",
            sha
        };
    }

    /*
       NORMALIZE
    */

    const classification =
        ai.classification || {};

    const mcqs =
        Array.isArray(ai.mcqs)
            ? ai.mcqs
            : [];

    const written =
        Array.isArray(ai.written_questions)
            ? ai.written_questions
            : [];

    const concepts =
        Array.isArray(ai.concepts)
            ? ai.concepts
            : [];

    const flashcards =
        Array.isArray(ai.flashcards)
            ? ai.flashcards
            : [];

    /*
       CHUNKS
    */

    console.log(
        "Creating semantic chunks..."
    );

    const chunks =
        createChunks(text);

    console.log(
        `Chunks: ${chunks.length}`
    );

    /*
       LOCAL RESULT
    */

    const result = {

        filename,

        full_path:
            filePath,

        sha256:
            sha,

        pages:
            info.pages,

        text_characters:
            text.length,

        ocr_used:
            false,

        model:
            GEMINI_MODEL,

        classification,

        mcqs,

        written_questions:
            written,

        concepts,

        flashcards,

        chunks:

            chunks.map(
                chunk => ({
                    index:
                        chunk.index,

                    text:
                        chunk.text
                })
            ),

        processed_at:
            new Date().toISOString()
    };

    const resultFile =
        path.join(
            RESULTS_DIR,
            `${sha}.json`
        );

    fs.writeFileSync(
        resultFile,
        JSON.stringify(
            result,
            null,
            2
        ),
        "utf8"
    );

    /*
       SUPABASE STORAGE
    */

    let storagePath =
        null;

    if (UPLOAD_STORAGE) {

        try {

            console.log(
                "Uploading PDF to Supabase Storage..."
            );

            storagePath =
                await uploadToSupabaseStorage(
                    filePath,
                    sha
                );

            console.log(
                "Storage upload complete."
            );

        } catch (error) {

            console.log(
                `Storage upload failed: ${error.message}`
            );
        }
    }

    /*
       SUPABASE DOCUMENT
    */

    let documentRow =
        null;

    if (WRITE_SUPABASE) {

        try {

            documentRow =
                await insertDocument({

                    sha256:
                        sha,

                    filename,

                    original_path:
                        filePath,

                    pages:
                        info.pages,

                    text_characters:
                        text.length,

                    exam:
                        classification.exam || null,

                    specific_exam:
                        classification.specific_exam || null,

                    subject:
                        classification.subject || null,

                    topic:
                        classification.topic || null,

                    document_type:
                        classification.document_type || null,

                    confidence:
                        classification.confidence || 0,

                    folder:
                        getOrganizationFolder(
                            classification
                        ),

                    reason:
                        classification.reason || null,

                    storage_path:
                        storagePath,

                    ai_model:
                        GEMINI_MODEL,

                    ocr_used:
                        false
                });

            console.log(
                "Document inserted into Supabase."
            );

        } catch (error) {

            console.log(
                `Document DB write failed: ${error.message}`
            );
        }
    }

    const documentId =
        documentRow?.id || null;

    /*
       MCQs
    */

    if (
        documentId &&
        mcqs.length
    ) {

        const rows =
            mcqs.map(
                item => ({

                    document_id:
                        documentId,

                    question:
                        item.question || "",

                    options:
                        item.options || [],

                    answer:
                        item.answer || "",

                    explanation:
                        item.explanation || "",

                    subject:
                        item.subject || null,

                    topic:
                        item.topic || null
                })
            );

        try {

            await insertRows(
                TABLES.mcqs,
                rows
            );

            console.log(
                `MCQs inserted: ${rows.length}`
            );

        } catch (error) {

            console.log(
                `MCQ DB write failed: ${error.message}`
            );
        }
    }

    /*
       WRITTEN
    */

    if (
        documentId &&
        written.length
    ) {

        const rows =
            written.map(
                item => ({

                    document_id:
                        documentId,

                    question:
                        item.question || "",

                    answer:
                        item.answer || "",

                    subject:
                        item.subject || null,

                    topic:
                        item.topic || null
                })
            );

        try {

            await insertRows(
                TABLES.written,
                rows
            );

            console.log(
                `Written questions inserted: ${rows.length}`
            );

        } catch (error) {

            console.log(
                `Written DB write failed: ${error.message}`
            );
        }
    }

    /*
       CONCEPTS
    */

    if (
        documentId &&
        concepts.length
    ) {

        const rows =
            concepts.map(
                item => ({

                    document_id:
                        documentId,

                    name:
                        item.name || "",

                    description:
                        item.description || "",

                    subject:
                        item.subject || null,

                    topic:
                        item.topic || null
                })
            );

        try {

            await insertRows(
                TABLES.concepts,
                rows
            );

            console.log(
                `Concepts inserted: ${rows.length}`
            );

        } catch (error) {

            console.log(
                `Concept DB write failed: ${error.message}`
            );
        }
    }

    /*
       FLASHCARDS
    */

    if (
        documentId &&
        flashcards.length
    ) {

        const rows =
            flashcards.map(
                item => ({

                    document_id:
                        documentId,

                    front:
                        item.front || "",

                    back:
                        item.back || "",

                    subject:
                        item.subject || null,

                    topic:
                        item.topic || null
                })
            );

        try {

            await insertRows(
                TABLES.flashcards,
                rows
            );

            console.log(
                `Flashcards inserted: ${rows.length}`
            );

        } catch (error) {

            console.log(
                `Flashcard DB write failed: ${error.message}`
            );
        }
    }

    /*
       CHUNKS
    */

    if (
        documentId &&
        chunks.length
    ) {

        const rows =
            [];

        for (
            const chunk
            of chunks
        ) {

            let embedding =
                null;

            if (
                ENABLE_EMBEDDINGS
            ) {

                try {

                    embedding =
                        await createEmbedding(
                            chunk.text
                        );

                } catch (error) {

                    console.log(
                        `Embedding failed for chunk ${chunk.index}: ${error.message}`
                    );
                }
            }

            rows.push({

                document_id:
                    documentId,

                chunk_index:
                    chunk.index,

                content:
                    chunk.text,

                embedding
            });
        }

        try {

            /*
               Only write chunks if embedding mode
               matches your database schema.
            */

            await insertRows(
                TABLES.chunks,
                rows
            );

            console.log(
                `Vector/text chunks inserted: ${rows.length}`
            );

        } catch (error) {

            console.log(
                `Chunk DB write failed: ${error.message}`
            );
        }
    }

    /*
       ORGANIZE FILE
    */

    const destinationFolder =
        getOrganizationFolder(
            classification
        );

    let finalPath =
        filePath;

    if (MOVE_FILES) {

        try {

            finalPath =
                moveFile(
                    filePath,
                    destinationFolder
                );

            console.log(
                `Moved → ${destinationFolder}`
            );

        } catch (error) {

            console.log(
                `File move failed: ${error.message}`
            );
        }

    } else {

        console.log(
            `MOVE_FILES=false — file not moved.`
        );

        console.log(
            `Would move → ${destinationFolder}`
        );
    }

    /*
       SAVE STATE
    */

    state[sha] = {

        filename,

        status:
            "completed",

        classification,

        pages:
            info.pages,

        text_characters:
            text.length,

        mcqs:
            mcqs.length,

        written_questions:
            written.length,

        concepts:
            concepts.length,

        flashcards:
            flashcards.length,

        chunks:
            chunks.length,

        storage_path:
            storagePath,

        result_file:
            resultFile,

        final_path:
            finalPath,

        updated_at:
            new Date().toISOString()
    };

    saveState(state);

    return {

        status:
            "completed",

        sha,

        filename,

        mcqs:
            mcqs.length,

        written:
            written.length,

        concepts:
            concepts.length,

        flashcards:
            flashcards.length,

        chunks:
            chunks.length
    };
}


/* -------------------------------------------------------------------
   MAIN
------------------------------------------------------------------- */

async function main() {

    console.log(`
======================================================================
                    BCSinsyt FULL AI INGESTION
======================================================================

PDF Root:
${PDF_ROOT}

OpenRouter Model:
${GEMINI_MODEL}

TEST LIMIT:
${TEST_LIMIT}

OCR:
DISABLED

Move files:
${MOVE_FILES}

Supabase Storage:
${UPLOAD_STORAGE}

Supabase DB:
${WRITE_SUPABASE}

Embeddings:
${ENABLE_EMBEDDINGS}

======================================================================
`);

    /*
       Check Poppler
    */

    const pdftotextPath =
        await findPoppler();

    console.log(
        `Poppler: ${pdftotextPath}`
    );

    /*
       Find PDFs
    */

    const pdfs =
        getPDFs(PDF_ROOT);

    console.log(
        `Found ${pdfs.length} PDFs.`
    );

    const selected =
        pdfs.slice(
            0,
            TEST_LIMIT
        );

    console.log(
        `Processing ${selected.length} PDF(s).`
    );

    /*
       Statistics
    */

    const stats = {

        processed:
            0,

        completed:
            0,

        ocr_required:
            0,

        pdf_errors:
            0,

        ai_failed:
            0,

        already_completed:
            0,

        mcqs:
            0,

        written_questions:
            0,

        concepts:
            0,

        flashcards:
            0,

        chunks:
            0
    };

    /*
       Sequential processing.

       IMPORTANT:
       Do NOT use Promise.all here.

       Sequential processing protects your free
       OpenRouter request quota.
    */

    for (
        let i = 0;
        i < selected.length;
        i++
    ) {

        const file =
            selected[i];

        console.log(
            `\n[${i + 1}/${selected.length}]`
        );

        try {

            const result =
                await processPDF(
                    file,
                    pdftotextPath
                );

            stats.processed++;

            switch (
            result.status
            ) {

                case "completed":

                    stats.completed++;

                    stats.mcqs +=
                        result.mcqs || 0;

                    stats.written_questions +=
                        result.written || 0;

                    stats.concepts +=
                        result.concepts || 0;

                    stats.flashcards +=
                        result.flashcards || 0;

                    stats.chunks +=
                        result.chunks || 0;

                    break;

                case "ocr_required":

                    stats.ocr_required++;

                    break;

                case "pdf_error":

                    stats.pdf_errors++;

                    break;

                case "ai_failed":

                    stats.ai_failed++;

                    break;

                case "already_completed":

                    stats.already_completed++;

                    break;
            }

        } catch (error) {

            console.log(
                `FATAL PDF ERROR: ${error.message}`
            );

            stats.pdf_errors++;
        }

        /*
           Small delay between AI requests.
        */

        await sleep(1000);
    }

    /*
       SUMMARY
    */

    fs.writeFileSync(

        SUMMARY_FILE,

        JSON.stringify(
            {
                generated_at:
                    new Date().toISOString(),

                root:
                    PDF_ROOT,

                model:
                    GEMINI_MODEL,

                test_limit:
                    TEST_LIMIT,

                stats

            },
            null,
            2
        ),

        "utf8"
    );

    console.log(`
======================================================================
                         FINAL RESULT
======================================================================

Processed:
${stats.processed}

Successfully AI processed:
${stats.completed}

OCR-required / SKIPPED:
${stats.ocr_required}

Broken PDF:
${stats.pdf_errors}

AI failures:
${stats.ai_failed}

Already completed:
${stats.already_completed}

MCQs:
${stats.mcqs}

Written questions:
${stats.written_questions}

Concepts:
${stats.concepts}

Flashcards:
${stats.flashcards}

Chunks:
${stats.chunks}

======================================================================

State:
${STATE_FILE}

Results:
${RESULTS_DIR}

Summary:
${SUMMARY_FILE}

======================================================================
`);

}


main().catch(
    error => {

        console.error(
            "\nFATAL ERROR:"
        );

        console.error(
            error
        );

        process.exit(1);
    }
);