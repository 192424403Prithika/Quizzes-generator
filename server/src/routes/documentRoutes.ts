import { Router, Response } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { queryGet, queryAll, queryRun, UPLOADS_DIR } from '../db/database.js';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.js';
import { parseDocxBuffer, ParsedQuestion, ParseResult } from '../services/docxParser.js';
import { parsePdfBuffer } from '../services/pdfParser.js';
import { normalizeAnswer } from '../services/quizEvaluator.js';

export const documentRouter = Router();

function isPdfDocument(filename: string, mimetype?: string): boolean {
  return mimetype === 'application/pdf' || filename.toLowerCase().endsWith('.pdf');
}

function isDocxDocument(filename: string, mimetype?: string): boolean {
  return (
    mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    filename.toLowerCase().endsWith('.docx')
  );
}

async function parseDocumentBuffer(buffer: Buffer, filename: string, mimetype?: string): Promise<ParseResult> {
  if (isPdfDocument(filename, mimetype)) {
    return parsePdfBuffer(buffer);
  }
  return parseDocxBuffer(buffer);
}

function loadDocumentBuffer(doc: any): Buffer | null {
  const uploadedFilePath = path.join(UPLOADS_DIR, doc.filename);
  if (fs.existsSync(uploadedFilePath)) {
    return fs.readFileSync(uploadedFilePath);
  }
  if (process.platform === 'win32') {
    const userDownloadsPath = path.join('C:', 'Users', 'prith', 'Downloads', doc.original_name);
    if (fs.existsSync(userDownloadsPath)) {
      const buf = fs.readFileSync(userDownloadsPath);
      if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      fs.writeFileSync(uploadedFilePath, buf);
      return buf;
    }
  }
  return null;
}

function insertParsedQuestions(documentId: string, questions: ParsedQuestion[]): void {
  for (const q of questions) {
    const qId = crypto.randomUUID();
    queryRun(`
      INSERT INTO questions (
        id, document_id, question_number, question_text, options, correct_answer, topic, difficulty, explanation, confidence, question_type, answer_source, answer_confidence, answer_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
      qId,
      documentId,
      q.questionNumber,
      q.question,
      JSON.stringify(q.options),
      JSON.stringify(q.correctAnswer),
      q.topic,
      q.difficulty,
      q.explanation,
      q.confidence,
      q.type,
      q.answerSource || 'inline',
      q.answerConfidence || 'high',
      q.answerStatus || 'verified'
    );
  }
}

function getSavedQuestions(documentId: string) {
  return queryAll(`
    SELECT * FROM questions WHERE document_id = ? ORDER BY question_number ASC
  `, documentId).map((q: any) => ({
    ...q,
    options: parseJsonSafe(q.options, []),
    correct_answer: parseJsonSafe(q.correct_answer, []),
  }));
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB
  fileFilter: (_req, file, cb) => {
    if (isPdfDocument(file.originalname, file.mimetype) || isDocxDocument(file.originalname, file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only .pdf and .docx files are supported.'));
    }
  },
});

// Upload and parse PDF or DOCX file
documentRouter.post('/upload', requireAuth, upload.single('file'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'Please select a valid .pdf or .docx file to upload.' });
      return;
    }

    const userId = req.user!.id;
    const originalName = req.file.originalname;
    const fileSize = req.file.size;
    const buffer = req.file.buffer;

    const parseResult = await parseDocumentBuffer(buffer, originalName, req.file.mimetype);

    if (parseResult.questions.length === 0) {
      res.status(422).json({
        error: 'No recognizable questions found in the document. Please check that questions are numbered and have choices.',
        rawTextPreview: parseResult.rawText.slice(0, 500),
      });
      return;
    }

    const documentId = crypto.randomUUID();
    const ext = isPdfDocument(originalName, req.file.mimetype) ? '.pdf' : '.docx';
    const storedFilename = `${documentId}${ext}`;
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    fs.writeFileSync(path.join(UPLOADS_DIR, storedFilename), buffer);

    queryRun(`
      INSERT INTO documents (id, user_id, filename, original_name, file_size, question_count, parse_status, raw_text)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
      documentId,
      userId,
      storedFilename,
      originalName,
      fileSize,
      parseResult.questions.length,
      parseResult.confidenceWarning ? 'needs_review' : 'parsed',
      parseResult.rawText.slice(0, 10000)
    );

    insertParsedQuestions(documentId, parseResult.questions);

    const savedQuestions = getSavedQuestions(documentId);

    res.status(201).json({
      document: {
        id: documentId,
        filename: originalName,
        questionCount: parseResult.questions.length,
        topics: parseResult.topicsFound,
        confidenceWarning: parseResult.confidenceWarning,
      },
      questions: savedQuestions,
      analysisSummary: {
        totalFound: parseResult.totalFound,
        totalAnswerKeysFound: parseResult.totalAnswerKeysFound,
        validOptionsCount: parseResult.validOptionsCount,
        matchingAnswersCount: parseResult.matchingAnswersCount,
        needsReviewCount: parseResult.needsReviewCount,
      },
      ...(('failedBlocks' in parseResult) ? { failedBlocks: (parseResult as any).failedBlocks } : {}),
    });
  } catch (err: any) {
    console.error('[Document] Upload error:', err);
    res.status(500).json({ error: err.message || 'Failed to process document file.' });
  }
});

// Get document details and all questions with analysis summary
documentRouter.get('/:id', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const docId = String(req.params.id);
    const doc = queryGet(`
      SELECT * FROM documents WHERE id = ? AND user_id = ?
    `, docId, req.user!.id);

    if (!doc) {
      res.status(404).json({ error: 'Document not found or access unauthorized.' });
      return;
    }

    const questions = getSavedQuestions(doc.id);

    const totalFound = questions.length;
    const matchingAnswersCount = questions.filter((q: any) => q.answer_status === 'verified').length;
    const needsReviewCount = questions.filter((q: any) => q.answer_status === 'needs_review' || q.confidence === 'needs_review').length;
    const validOptionsCount = questions.filter((q: any) => Array.isArray(q.options) && q.options.length >= 2).length;
    const totalAnswerKeysFound = questions.filter((q: any) => q.correct_answer && q.correct_answer.length > 0).length;

    res.json({
      document: doc,
      questions,
      analysisSummary: {
        totalFound,
        totalAnswerKeysFound,
        validOptionsCount,
        matchingAnswersCount,
        needsReviewCount,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch document.' });
  }
});

// Re-parse existing document from original PDF or DOCX file
documentRouter.post('/:id/reparse', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const docId = String(req.params.id);
    const doc = queryGet('SELECT * FROM documents WHERE id = ? AND user_id = ?', docId, req.user!.id);
    if (!doc) {
      res.status(404).json({ error: 'Document not found or access unauthorized.' });
      return;
    }

    const buffer = loadDocumentBuffer(doc);
    if (!buffer) {
      res.status(400).json({ error: 'Original document file not found on server for re-parsing.' });
      return;
    }

    const parseResult = await parseDocumentBuffer(buffer, doc.original_name || doc.filename);

    // Delete existing questions for this document
    queryRun('DELETE FROM questions WHERE document_id = ?', docId);

    insertParsedQuestions(docId, parseResult.questions);

    queryRun(`
      UPDATE documents
      SET question_count = ?,
          parse_status = ?,
          raw_text = ?
      WHERE id = ?
    `,
      parseResult.questions.length,
      parseResult.confidenceWarning ? 'needs_review' : 'parsed',
      parseResult.rawText.slice(0, 10000),
      docId
    );

    const savedQuestions = getSavedQuestions(docId);

    res.json({
      document: {
        ...doc,
        question_count: parseResult.questions.length,
        parse_status: parseResult.confidenceWarning ? 'needs_review' : 'parsed',
      },
      questions: savedQuestions,
      analysisSummary: {
        totalFound: parseResult.totalFound,
        totalAnswerKeysFound: parseResult.totalAnswerKeysFound,
        validOptionsCount: parseResult.validOptionsCount,
        matchingAnswersCount: parseResult.matchingAnswersCount,
        needsReviewCount: parseResult.needsReviewCount,
      },
    });
  } catch (err: any) {
    console.error('[Document] Reparse error:', err);
    res.status(500).json({ error: err.message || 'Failed to re-parse document.' });
  }
});

// Developer Debug endpoint for document intermediate extraction and diagnostics
documentRouter.get('/:id/debug', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const docId = String(req.params.id);
    const doc = queryGet('SELECT * FROM documents WHERE id = ? AND user_id = ?', docId, req.user!.id);
    if (!doc) {
      res.status(404).json({ error: 'Document not found or access unauthorized.' });
      return;
    }

    const buffer = loadDocumentBuffer(doc);

    let intermediateBlocks: any[] = [];
    let parserSummary: any = null;
    if (buffer) {
      const parsed = await parseDocumentBuffer(buffer, doc.original_name || doc.filename);
      intermediateBlocks = parsed.intermediateBlocks || [];
      parserSummary = {
        totalFound: parsed.totalFound,
        totalAnswerKeysFound: parsed.totalAnswerKeysFound,
        validOptionsCount: parsed.validOptionsCount,
        matchingAnswersCount: parsed.matchingAnswersCount,
        needsReviewCount: parsed.needsReviewCount,
      };
    }

    const questions = getSavedQuestions(doc.id);

    res.json({
      document: doc,
      questions,
      intermediateBlocks,
      parserSummary,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch debug info.' });
  }
});

// Update question details (manual review before generating quiz)
documentRouter.put('/:id/questions/:questionId', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const documentId = String(req.params.id);
    const questionId = String(req.params.questionId);
    const { question_text, options, correct_answer, topic, difficulty, explanation, type } = req.body;

    const doc = queryGet('SELECT id FROM documents WHERE id = ? AND user_id = ?', documentId, req.user!.id);
    if (!doc) {
      res.status(404).json({ error: 'Document not found or access unauthorized.' });
      return;
    }

    // Ensure options and correct_answer are normalized
    let formattedOptions = options;
    if (Array.isArray(options)) {
      formattedOptions = options.map((opt: any, idx: number) => {
        if (typeof opt === 'object' && opt.id && opt.text) return opt;
        const letter = String.fromCharCode(65 + idx);
        const match = String(opt).match(/^([A-Da-d1-4])[\.\)\:\-]\s*(.*)/);
        return {
          id: match ? match[1].toUpperCase() : letter,
          text: match ? match[2] : String(opt),
        };
      });
    }

    const normalizedCorrect = normalizeAnswer(correct_answer, formattedOptions);

    queryRun(`
      UPDATE questions
      SET question_text = COALESCE(?, question_text),
          options = COALESCE(?, options),
          correct_answer = COALESCE(?, correct_answer),
          topic = COALESCE(?, topic),
          difficulty = COALESCE(?, difficulty),
          explanation = COALESCE(?, explanation),
          question_type = COALESCE(?, question_type),
          confidence = 'high'
      WHERE id = ? AND document_id = ?
    `,
      question_text ? question_text.trim() : null,
      formattedOptions ? JSON.stringify(formattedOptions) : null,
      JSON.stringify(normalizedCorrect),
      typeof topic === 'string' ? topic.trim() : null,
      typeof difficulty === 'string' ? difficulty : null,
      explanation || null,
      type || null,
      questionId,
      documentId
    );

    const updated = queryGet('SELECT * FROM questions WHERE id = ?', questionId) as any;
    res.json({
      question: {
        ...updated,
        options: parseJsonSafe(updated.options, []),
        correct_answer: parseJsonSafe(updated.correct_answer, []),
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update question.' });
  }
});

// Delete document
documentRouter.delete('/:id', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const docId = String(req.params.id);
    const result = queryRun(`
      DELETE FROM documents WHERE id = ? AND user_id = ?
    `, docId, req.user!.id);

    if (result.changes === 0) {
      res.status(404).json({ error: 'Document not found or access unauthorized.' });
      return;
    }

    res.json({ success: true, message: 'Document deleted successfully.' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete document.' });
  }
});

function parseJsonSafe(val: any, fallback: any = []): any {
  if (typeof val !== 'string') return val ?? fallback;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}
