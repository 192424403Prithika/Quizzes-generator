import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { initDatabase, db } from './db/database.js';
import { parseDocxBuffer } from './services/docxParser.js';

async function updateDbDoc() {
  initDatabase();
  console.log('initDatabase called, migrations completed.');

  // Copy real docx files from Downloads to server/uploads/
  const UPLOADS_DIR = path.resolve('c:/Quizes/server/uploads');
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  const doc1Path = 'C:/Users/prith/Downloads/DSA06_Unit1_120_MCQ (1).docx';
  if (fs.existsSync(doc1Path)) {
    fs.copyFileSync(doc1Path, path.join(UPLOADS_DIR, 'b337affe-29f2-4b7f-b839-b92e8d4507e7.docx'));
    fs.copyFileSync(doc1Path, path.join(UPLOADS_DIR, '8d56760c-5a6d-473d-a603-a4c02f51d02b.docx'));
    console.log('Copied DSA06_Unit1_120_MCQ (1).docx to uploads');
  }

  // Find all documents
  const docs = db.prepare('SELECT id, filename, original_name FROM documents').all() as any[];
  console.log('Existing documents:', docs);

  for (const doc of docs) {
    if (doc.original_name.includes('DSA06_Unit1_120_MCQ')) {
      console.log('Re-parsing document:', doc.id, doc.original_name);
      const buf = fs.readFileSync(path.join(UPLOADS_DIR, 'b337affe-29f2-4b7f-b839-b92e8d4507e7.docx'));
      const parsed = await parseDocxBuffer(buf);

      // Delete existing questions
      db.prepare('DELETE FROM questions WHERE document_id = ?').run(doc.id);

      const insertStmt = db.prepare(`
        INSERT INTO questions (
          id, document_id, question_number, question_text, options, correct_answer, topic, difficulty, explanation, confidence, question_type, answer_source, answer_confidence, answer_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const q of parsed.questions) {
        insertStmt.run(
          crypto.randomUUID(),
          doc.id,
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

      db.prepare('UPDATE documents SET question_count = ?, parse_status = ? WHERE id = ?').run(
        parsed.questions.length,
        'parsed',
        doc.id
      );

      console.log(`Document ${doc.id} updated with ${parsed.questions.length} questions.`);

      // Verify Question 95
      const q95 = db.prepare('SELECT * FROM questions WHERE document_id = ? AND question_number = 95').get(doc.id) as any;
      console.log('DB Question 95:', {
        question_number: q95.question_number,
        correct_answer: q95.correct_answer,
        answer_source: q95.answer_source,
        answer_status: q95.answer_status,
      });
    }
  }
}

updateDbDoc().catch(console.error);
