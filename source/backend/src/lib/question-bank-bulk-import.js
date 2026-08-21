"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bulkImportQuestionBankFromZip = bulkImportQuestionBankFromZip;
const adm_zip_1 = __importDefault(require("adm-zip"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const uuid_1 = require("uuid");
const xlsx_1 = require("xlsx");
const env_1 = require("../config/env");
const convert_upload_image_1 = require("./convert-upload-image");
function __importDefault(mod) {
    return (mod && mod.__esModule) ? mod : { default: mod };
}
const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.jfif']);
const MCQ_IDS = ['a', 'b', 'c', 'd'];
function normalizeHeaderKey(key) {
    return String(key ?? '').trim().toLowerCase().replace(/\s+/g, '');
}
function normalizeRecord(raw) {
    const out = {};
    for (const [k, v] of Object.entries(raw)) {
        out[normalizeHeaderKey(k)] = String(v ?? '').trim();
    }
    return out;
}
function normalizeType(raw) {
    const t = String(raw || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
    if (!t || t === 'mcq' || t === 'multiplechoice')
        return 'multiple_choice';
    if (t === 'truefalse' || t === 'tf')
        return 'true_false';
    if (t === 'shortanswer' || t === 'text')
        return 'short_answer';
    if (t === 'multipleshortanswer' || t === 'multipleshortanswers' || t === 'msa' || t === 'multishortanswer') {
        return 'multiple_short_answer';
    }
    return String(raw || 'multiple_choice').trim().toLowerCase();
}
function parseCsvText(text) {
    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;
    const pushCell = () => {
        row.push(cell);
        cell = '';
    };
    const pushRow = () => {
        if (row.length > 0 || cell)
            pushCell();
        if (row.some((c) => c.trim()))
            rows.push(row);
        row = [];
    };
    const clean = text.replace(/^\uFEFF/, '');
    for (let i = 0; i < clean.length; i++) {
        const ch = clean[i];
        const next = clean[i + 1];
        if (inQuotes) {
            if (ch === '"' && next === '"') {
                cell += '"';
                i++;
            }
            else if (ch === '"') {
                inQuotes = false;
            }
            else {
                cell += ch;
            }
        }
        else if (ch === '"') {
            inQuotes = true;
        }
        else if (ch === ',') {
            pushCell();
        }
        else if (ch === '\n' || (ch === '\r' && next === '\n')) {
            if (ch === '\r')
                i++;
            pushRow();
        }
        else if (ch !== '\r') {
            cell += ch;
        }
    }
    pushRow();
    if (rows.length < 2)
        return [];
    const headers = rows[0].map((h) => normalizeHeaderKey(h));
    return rows.slice(1).map((cells) => {
        const obj = {};
        headers.forEach((h, idx) => {
            obj[h] = (cells[idx] ?? '').trim();
        });
        return obj;
    });
}
function buildImageLookup(zip) {
    const lookup = new Map();
    for (const entry of zip.getEntries()) {
        if (entry.isDirectory)
            continue;
        const ext = path_1.default.extname(entry.entryName).toLowerCase();
        if (!IMAGE_EXTS.has(ext))
            continue;
        const data = { buffer: entry.getData(), originalName: path_1.default.basename(entry.entryName) };
        const base = data.originalName.toLowerCase();
        lookup.set(base, data);
        const normalizedPath = entry.entryName.replace(/\\/g, '/').toLowerCase();
        lookup.set(normalizedPath, data);
        const withoutImagesPrefix = normalizedPath.replace(/^images\//, '');
        if (withoutImagesPrefix !== normalizedPath)
            lookup.set(withoutImagesPrefix, data);
    }
    return lookup;
}
function resolveImageRef(ref, lookup) {
    const trimmed = String(ref || '').trim();
    if (!trimmed)
        return null;
    const candidates = [
        trimmed.toLowerCase(),
        path_1.default.basename(trimmed).toLowerCase(),
        trimmed.replace(/\\/g, '/').toLowerCase(),
        `images/${path_1.default.basename(trimmed).toLowerCase()}`,
    ];
    for (const key of candidates) {
        const hit = lookup.get(key);
        if (hit)
            return hit;
    }
    return null;
}
function findSpreadsheetEntry(zip) {
    const files = zip.getEntries().filter((e) => !e.isDirectory);
    const scored = files
        .map((entry) => {
        const name = entry.entryName.replace(/\\/g, '/');
        const base = path_1.default.basename(name).toLowerCase();
        const ext = path_1.default.extname(base);
        if (ext !== '.csv' && ext !== '.xlsx' && ext !== '.xls')
            return null;
        let score = 0;
        if (base.includes('question'))
            score += 10;
        if (base === 'questions.csv' || base === 'questions.xlsx')
            score += 20;
        if (ext === '.csv')
            score += 2;
        return { entry, score };
    })
        .filter(Boolean)
        .sort((a, b) => b.score - a.score);
    return scored[0]?.entry ?? null;
}
function parseSpreadsheetBuffer(buffer, filename) {
    const ext = path_1.default.extname(filename).toLowerCase();
    if (ext === '.csv') {
        return parseCsvText(buffer.toString('utf8'));
    }
    const wb = xlsx_1.read(buffer, { type: 'buffer' });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    if (!sheet)
        return [];
    const json = xlsx_1.utils.sheet_to_json(sheet, { defval: '' });
    return json.map(normalizeRecord);
}
function buildOptionsPayload(row, type) {
    const optionsJson = row.options?.trim();
    if (optionsJson) {
        try {
            const parsed = JSON.parse(optionsJson);
            if (!Array.isArray(parsed))
                throw new Error('not array');
            let correctAnswer = row.correctanswer?.trim() || '';
            if (correctAnswer) {
                for (const o of parsed) {
                    o.isCorrect = String(o.id) === correctAnswer;
                }
            }
            else {
                const hit = parsed.find((o) => o.isCorrect);
                if (hit?.id)
                    correctAnswer = String(hit.id);
            }
            if (!correctAnswer)
                return { error: 'correctAnswer required when using options JSON' };
            return { options: JSON.stringify(parsed), correctAnswer };
        }
        catch {
            return { error: 'invalid options JSON' };
        }
    }
    const correctRaw = (row.correctanswer || row.correct || '').trim().toLowerCase();
    if (type === 'true_false') {
        const isTrue = ['true', 't', '1', 'yes', 'صح', 'صحيح'].includes(correctRaw);
        const isFalse = ['false', 'f', '0', 'no', 'خطأ', 'خطا'].includes(correctRaw);
        if (!isTrue && !isFalse)
            return { error: 'correctAnswer must be true or false' };
        const correctAnswer = isTrue ? 'true' : 'false';
        return {
            correctAnswer,
            options: JSON.stringify([
                { id: 'true', text: 'True', textAr: 'صح', isCorrect: correctAnswer === 'true' },
                { id: 'false', text: 'False', textAr: 'خطأ', isCorrect: correctAnswer === 'false' },
            ]),
        };
    }
    if (type === 'short_answer') {
        const ans = row.answer?.trim() || row.optiona?.trim() || correctRaw;
        if (!ans)
            return { error: 'answer required for short_answer' };
        return {
            correctAnswer: 'ans',
            options: JSON.stringify([{ id: 'ans', text: ans, textAr: ans, isCorrect: true }]),
        };
    }
    if (type === 'multiple_short_answer') {
        const rawAnswers = row.answer?.trim() || row.optiona?.trim() || correctRaw;
        if (!rawAnswers)
            return { error: 'answer required for multiple_short_answer' };
        const answers = rawAnswers.split(/[|;]/).map((a) => a.trim()).filter(Boolean);
        if (!answers.length)
            return { error: 'answer required for multiple_short_answer' };
        return {
            correctAnswer: 'msa',
            options: JSON.stringify(answers.map((text, i) => ({
                id: `msa_${i}`,
                text,
                textAr: text,
                textEn: text,
                isCorrect: true,
            }))),
        };
    }
    const optionKeys = ['optiona', 'optionb', 'optionc', 'optiond'];
    const optionImageKeys = ['optionaimage', 'optionbimage', 'optioncimage', 'optiondimage'];
    const options = [];
    const optionImageFiles = {};
    for (let i = 0; i < optionKeys.length; i++) {
        const text = row[optionKeys[i]]?.trim();
        const imageRef = row[optionImageKeys[i]]?.trim();
        if (!text && !imageRef)
            continue;
        const id = MCQ_IDS[i];
        const isCorrect = correctRaw === id ||
            correctRaw === id.toUpperCase() ||
            correctRaw === String(i + 1);
        options.push({
            id,
            text: text || id.toUpperCase(),
            textAr: text || id.toUpperCase(),
            isCorrect,
            ...(imageRef ? { image: imageRef } : {}),
        });
        if (imageRef)
            optionImageFiles[id] = imageRef;
    }
    if (options.length < 2)
        return { error: 'at least two options required (optionA, optionB, ...)' };
    if (!options.some((o) => o.isCorrect)) {
        const mapped = correctRaw === 'a' || correctRaw === 'b' || correctRaw === 'c' || correctRaw === 'd'
            ? correctRaw
            : correctRaw === '1' ? 'a' : correctRaw === '2' ? 'b' : correctRaw === '3' ? 'c' : correctRaw === '4' ? 'd' : '';
        if (mapped) {
            for (const o of options)
                o.isCorrect = o.id === mapped;
        }
    }
    const correct = options.find((o) => o.isCorrect);
    if (!correct)
        return { error: 'correctAnswer required (A, B, C, or D)' };
    return {
        correctAnswer: correct.id,
        options: JSON.stringify(options),
        optionImageFiles,
    };
}
function rowToImportPayload(row, rowNumber, defaultCategory) {
    const question = row.question?.trim();
    const questionAr = row.questionar?.trim();
    const questionImageFile = row.questionimage?.trim() || row.image?.trim() || '';
    if (!question && !questionAr && !questionImageFile) {
        return { error: `Row ${rowNumber}: add question text or questionImage` };
    }
    const type = normalizeType(row.type || 'multiple_choice');
    const built = buildOptionsPayload(row, type);
    if ('error' in built)
        return { error: `Row ${rowNumber}: ${built.error}` };
    return {
        payload: {
            question: question || questionAr || undefined,
            questionAr: questionAr || undefined,
            questionImageFile: questionImageFile || undefined,
            type,
            category: row.category?.trim() || defaultCategory || undefined,
            difficulty: row.difficulty?.trim() || 'medium',
            correctAnswer: built.correctAnswer,
            options: built.options,
            points: Math.max(1, Number(row.points) || 1),
            optionImageFiles: built.optionImageFiles ?? {},
        },
    };
}
async function persistImageBuffer(userId, imageData, registerUpload) {
    const uploadDir = path_1.default.resolve(env_1.env.uploadDir);
    if (!fs_1.default.existsSync(uploadDir))
        fs_1.default.mkdirSync(uploadDir, { recursive: true });
    const ext = path_1.default.extname(imageData.originalName) || '.png';
    const filename = `${(0, uuid_1.v4)()}${ext}`;
    const filePath = path_1.default.join(uploadDir, filename);
    fs_1.default.writeFileSync(filePath, imageData.buffer);
    const mime = ext === '.png'
        ? 'image/png'
        : ext === '.gif'
            ? 'image/gif'
            : ext === '.webp'
                ? 'image/webp'
                : 'image/jpeg';
    let file = {
        fieldname: 'file',
        originalname: imageData.originalName,
        encoding: '7bit',
        mimetype: mime,
        size: imageData.buffer.length,
        destination: uploadDir,
        filename,
        path: filePath,
    };
    file = await (0, convert_upload_image_1.convertUploadedImageToWebp)(file);
    const uploaded = await registerUpload(userId, file);
    return uploaded?.url ? uploaded.url : `/${path_1.default.join('uploads', file.filename).replace(/\\/g, '/')}`;
}
async function applyImagesToQuestion(userId, payload, lookup, registerUpload, cache) {
    let questionImageUrl;
    if (payload.questionImageFile) {
        const key = payload.questionImageFile.toLowerCase();
        if (!cache.has(key)) {
            const ref = resolveImageRef(payload.questionImageFile, lookup);
            if (!ref)
                throw new Error(`Image not found in ZIP: ${payload.questionImageFile}`);
            cache.set(key, await persistImageBuffer(userId, ref, registerUpload));
        }
        questionImageUrl = cache.get(key);
    }
    let options = JSON.parse(payload.options);
    if (payload.optionImageFiles && options.length) {
        options = await Promise.all(options.map(async (opt) => {
            const imageRef = payload.optionImageFiles[opt.id] || (typeof opt.image === 'string' && !opt.image.startsWith('/') && !opt.image.startsWith('http') ? opt.image : '');
            if (!imageRef)
                return opt;
            const key = imageRef.toLowerCase();
            if (!cache.has(key)) {
                const ref = resolveImageRef(imageRef, lookup);
                if (!ref)
                    throw new Error(`Image not found in ZIP: ${imageRef}`);
                cache.set(key, await persistImageBuffer(userId, ref, registerUpload));
            }
            return { ...opt, image: cache.get(key) };
        }));
    }
    return {
        question: payload.question,
        questionAr: payload.questionAr,
        questionImageUrl,
        type: payload.type,
        category: payload.category,
        difficulty: payload.difficulty,
        correctAnswer: payload.correctAnswer,
        options: JSON.stringify(options),
        points: payload.points,
    };
}
async function bulkImportQuestionBankFromZip(userId, zipBuffer, { defaultCategory, registerUpload, createQuestionBankItem, }) {
    const zip = new adm_zip_1.default(zipBuffer);
    const sheetEntry = findSpreadsheetEntry(zip);
    if (!sheetEntry) {
        return { imported: 0, errors: ['No questions.csv or questions.xlsx found in ZIP'] };
    }
    const records = parseSpreadsheetBuffer(sheetEntry.getData(), sheetEntry.entryName);
    if (!records.length) {
        return { imported: 0, errors: ['Spreadsheet has no question rows'] };
    }
    const imageLookup = buildImageLookup(zip);
    const imageCache = new Map();
    const errors = [];
    let imported = 0;
    for (let i = 0; i < records.length; i++) {
        const rowNumber = i + 2;
        const parsed = rowToImportPayload(records[i], rowNumber, defaultCategory);
        if ('error' in parsed) {
            errors.push(parsed.error);
            continue;
        }
        try {
            const data = await applyImagesToQuestion(userId, parsed.payload, imageLookup, registerUpload, imageCache);
            await createQuestionBankItem(data);
            imported += 1;
        }
        catch (err) {
            errors.push(`Row ${rowNumber}: ${err instanceof Error ? err.message : 'Import failed'}`);
        }
    }
    return { imported, errors, totalRows: records.length };
}
