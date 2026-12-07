const fs = require("fs");
const path = require("path");
const { PDFDocument } = require("pdf-lib");

// Usage:
// node inventory_pdfs.js my_pdfs
//
// Optional:
// node inventory_pdfs.js my_pdfs pdf_inventory.json

const ROOT = process.argv[2] || "./my_pdfs";
const OUT = process.argv[3] || "./pdf_inventory.json";

// ---------------------------------------------------------
// Find every PDF recursively
// ---------------------------------------------------------

function walk(dir) {
    const results = [];

    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);

        if (entry.isDirectory()) {
            results.push(...walk(fullPath));
        } else if (
            entry.isFile() &&
            entry.name.toLowerCase().endsWith(".pdf")
        ) {
            results.push(fullPath);
        }
    }

    return results;
}

// ---------------------------------------------------------
// Format file size
// ---------------------------------------------------------

function formatBytes(bytes) {
    if (bytes < 1024) {
        return `${bytes} B`;
    }

    if (bytes < 1024 ** 2) {
        return `${(bytes / 1024).toFixed(2)} KB`;
    }

    if (bytes < 1024 ** 3) {
        return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
    }

    return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

// ---------------------------------------------------------
// Read information from one PDF
// ---------------------------------------------------------

async function inspectPdf(file) {
    const stat = fs.statSync(file);
    const buffer = fs.readFileSync(file);

    const absoluteRoot = path.resolve(ROOT);
    const absoluteFile = path.resolve(file);

    const relativePath = path.relative(
        absoluteRoot,
        absoluteFile
    );

    const item = {
        filename: path.basename(file),

        full_path: absoluteFile,

        relative_path: relativePath,

        folder: path.dirname(relativePath),

        extension: path.extname(file).toLowerCase(),

        size_bytes: stat.size,

        size_human: formatBytes(stat.size),

        created: stat.birthtime.toISOString(),

        modified: stat.mtime.toISOString(),

        pages: null,

        title: null,

        author: null,

        subject: null,

        keywords: null,

        creator: null,

        producer: null,

        creation_date_pdf: null,

        modification_date_pdf: null,

        pdf_version: null,

        encrypted: null,

        error: null
    };

    try {
        const pdf = await PDFDocument.load(buffer, {
            ignoreEncryption: true,
            updateMetadata: false
        });

        // Page count
        item.pages = pdf.getPageCount();

        // PDF metadata
        item.title = pdf.getTitle() || null;

        item.author = pdf.getAuthor() || null;

        item.subject = pdf.getSubject() || null;

        item.keywords = pdf.getKeywords() || null;

        item.creator = pdf.getCreator() || null;

        item.producer = pdf.getProducer() || null;

        // PDF dates
        const creationDate = pdf.getCreationDate();

        if (creationDate) {
            item.creation_date_pdf =
                creationDate.toISOString();
        }

        const modificationDate =
            pdf.getModificationDate();

        if (modificationDate) {
            item.modification_date_pdf =
                modificationDate.toISOString();
        }

        // PDF version/header
        item.pdf_version =
            pdf.context.header || null;

        item.encrypted = false;

    } catch (error) {

        item.error =
            error && error.message
                ? error.message
                : String(error);
    }

    return item;
}

// ---------------------------------------------------------
// MAIN
// ---------------------------------------------------------

(async () => {

    console.log("");
    console.log("==============================================");
    console.log("       BCSinsyt PDF INVENTORY SCANNER");
    console.log("==============================================");
    console.log("");

    // Check folder
    if (!fs.existsSync(ROOT)) {

        console.error(
            `ERROR: Folder not found: ${path.resolve(ROOT)}`
        );

        console.log("");
        console.log(
            "Example:"
        );

        console.log(
            "node inventory_pdfs.js my_pdfs"
        );

        process.exit(1);
    }

    // Find PDFs
    const files = walk(ROOT);

    console.log(
        `Found ${files.length} PDF files.`
    );

    console.log("");
    console.log("Scanning PDFs...");
    console.log("");

    const inventory = [];

    // Process PDFs one by one
    for (let i = 0; i < files.length; i++) {

        const file = files[i];

        process.stdout.write(
            `\r[${i + 1}/${files.length}] ${path.basename(file).slice(0, 80)}`
        );

        const result =
            await inspectPdf(file);

        inventory.push(result);
    }

    console.log("");
    console.log("");

    // -----------------------------------------------------
    // Calculate totals
    // -----------------------------------------------------

    const totalSize =
        inventory.reduce(
            (total, pdf) =>
                total + pdf.size_bytes,
            0
        );

    const totalPages =
        inventory.reduce(
            (total, pdf) =>
                total + (pdf.pages || 0),
            0
        );

    const readable =
        inventory.filter(
            pdf => pdf.pages !== null
        ).length;

    const failed =
        inventory.filter(
            pdf => pdf.error
        ).length;

    // -----------------------------------------------------
    // Final JSON object
    // -----------------------------------------------------

    const report = {

        generated_at:
            new Date().toISOString(),

        root_folder:
            path.resolve(ROOT),

        total_pdfs:
            inventory.length,

        total_pages:
            totalPages,

        total_size_bytes:
            totalSize,

        total_size_human:
            formatBytes(totalSize),

        readable_pdfs:
            readable,

        failed_pdfs:
            failed,

        inventory:
            inventory
    };

    // -----------------------------------------------------
    // Save JSON
    // -----------------------------------------------------

    fs.writeFileSync(
        OUT,
        JSON.stringify(
            report,
            null,
            2
        ),
        "utf8"
    );

    // -----------------------------------------------------
    // Save CSV
    // -----------------------------------------------------

    const csvOut =
        OUT.replace(
            /\.json$/i,
            ".csv"
        );

    const columns = [

        "filename",

        "relative_path",

        "folder",

        "size_human",

        "pages",

        "title",

        "author",

        "subject",

        "keywords",

        "creator",

        "producer",

        "created",

        "modified",

        "creation_date_pdf",

        "modification_date_pdf",

        "pdf_version",

        "encrypted",

        "error"
    ];

    function escapeCSV(value) {

        if (
            value === null ||
            value === undefined
        ) {
            return '""';
        }

        return (
            '"' +
            String(value)
                .replace(/"/g, '""') +
            '"'
        );
    }

    const csvRows = [];

    // Header
    csvRows.push(
        columns.join(",")
    );

    // Data
    for (const pdf of inventory) {

        const row =
            columns.map(
                column =>
                    escapeCSV(pdf[column])
            );

        csvRows.push(
            row.join(",")
        );
    }

    fs.writeFileSync(
        csvOut,
        csvRows.join("\n"),
        "utf8"
    );

    // -----------------------------------------------------
    // Final output
    // -----------------------------------------------------

    console.log("");
    console.log("==============================================");
    console.log("                 COMPLETE");
    console.log("==============================================");
    console.log("");

    console.log(
        `PDFs found:       ${inventory.length}`
    );

    console.log(
        `Total pages:      ${totalPages.toLocaleString()}`
    );

    console.log(
        `Total size:       ${formatBytes(totalSize)}`
    );

    console.log(
        `Readable PDFs:    ${readable}`
    );

    console.log(
        `Failed PDFs:      ${failed}`
    );

    console.log("");

    console.log(
        `JSON report:      ${path.resolve(OUT)}`
    );

    console.log(
        `CSV report:       ${path.resolve(csvOut)}`
    );

    console.log("");

    console.log(
        "You can now open pdf_inventory.csv in Excel."
    );

    console.log("");

})();