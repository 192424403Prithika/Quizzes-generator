import { db } from './database.js';
import crypto from 'node:crypto';
import { normalizeAnswer, QuestionOption } from '../services/quizEvaluator.js';

console.log('--- STARTING DATABASE REPAIR & NORMALIZATION ---');

function cleanString(str: string): string {
  return str
    .toLowerCase()
    .replace(/^[\(\[\{]?[a-d1-4][\)\]\}][\.\:\-]?\s*/i, '')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const docId = 'b337affe-29f2-4b7f-b839-b92e8d4507e7';

// 1. Delete questions > 120 (bogus rows from answer key)
db.prepare('DELETE FROM questions WHERE document_id = ? AND question_number > 120').run(docId);
db.prepare('UPDATE documents SET question_count = 120 WHERE id = ?').run(docId);

// 2. Normalize questions 1 to 120
const qs = db.prepare('SELECT * FROM questions WHERE document_id = ? ORDER BY question_number ASC').all(docId) as any[];
console.log('Valid questions to normalize:', qs.length);

for (const q of qs) {
  let rawOpts: any[] = [];
  try {
    rawOpts = JSON.parse(q.options);
  } catch {}

  const canonicalOpts: QuestionOption[] = rawOpts.map((opt: any, idx: number) => {
    let str = typeof opt === 'object' && opt.text !== undefined ? opt.text : String(opt);
    if (str.includes('QUICK ANSWER KEY')) {
      str = str.split('QUICK ANSWER KEY')[0].trim();
    }
    const match = str.match(/^(?:[\(\[]?([A-Da-d1-4])[\)\]][\.\:\-]?\s*|([A-Da-d1-4])[\.\)\:\-]\s+)(.*)/);
    if (match) {
      const letter = (match[1] || match[2]).toUpperCase();
      const mapped = (({ '1': 'A', '2': 'B', '3': 'C', '4': 'D' } as Record<string, string>)[letter]) || letter;
      return { id: mapped, text: (match[3] || '').trim() };
    }
    return { id: String.fromCharCode(65 + idx), text: str.trim() };
  });

  const normalizedCorrect = normalizeAnswer(q.correct_answer, canonicalOpts);

  db.prepare(`
    UPDATE questions
    SET options = ?,
        correct_answer = ?,
        question_type = 'single_choice'
    WHERE id = ?
  `).run(JSON.stringify(canonicalOpts), JSON.stringify(normalizedCorrect), q.id);
}

// 3. Re-evaluate quiz 660f5505-5955-4c1c-b5fe-245b7e11ad99
const quizId = '660f5505-5955-4c1c-b5fe-245b7e11ad99';
db.prepare('DELETE FROM quiz_answers WHERE quiz_id = ? AND question_id NOT IN (SELECT id FROM questions WHERE document_id = ?)').run(quizId, docId);

const qas = db.prepare(`
  SELECT qa.id as answer_id, qa.user_answer, q.id as question_id, q.question_number, q.options, q.correct_answer, q.topic
  FROM quiz_answers qa
  JOIN questions q ON qa.question_id = q.id
  WHERE qa.quiz_id = ?
  ORDER BY q.question_number ASC
`).all(quizId) as any[];

console.log('Quiz answers to re-evaluate:', qas.length);

let correct = 0;
let wrong = 0;
let unanswered = 0;
const topicStats: Record<string, { total: number; correct: number }> = {};

for (const qa of qas) {
  const opts: QuestionOption[] = JSON.parse(qa.options);
  const correctArr: string[] = JSON.parse(qa.correct_answer);
  const userNormalized = normalizeAnswer(qa.user_answer, opts);

  const isAnswered = userNormalized.length > 0;
  const isCorrect = isAnswered && correctArr.length > 0 && userNormalized[0] === correctArr[0];

  if (!isAnswered) {
    unanswered++;
  } else if (isCorrect) {
    correct++;
  } else {
    wrong++;
  }

  const topic = qa.topic || 'General Concepts';
  if (!topicStats[topic]) topicStats[topic] = { total: 0, correct: 0 };
  topicStats[topic].total++;
  if (isCorrect) topicStats[topic].correct++;

  db.prepare(`
    UPDATE quiz_answers
    SET user_answer = ?,
        correct_answer = ?,
        is_correct = ?
    WHERE id = ?
  `).run(JSON.stringify(userNormalized), JSON.stringify(correctArr), isCorrect ? 1 : 0, qa.answer_id);
}

const total = qas.length;
const pct = total > 0 ? Math.round((correct / total) * 1000) / 10 : 0;
console.log(`Re-evaluated Quiz Results: Total = ${total}, Correct = ${correct}, Wrong = ${wrong}, Unanswered = ${unanswered}, Pct = ${pct}%`);

db.prepare(`
  UPDATE quizzes
  SET total_questions = ?,
      score = ?,
      percentage = ?,
      correct_count = ?,
      wrong_count = ?,
      unanswered_count = ?
  WHERE id = ?
`).run(total, correct, pct, correct, wrong, unanswered, quizId);

// Update performance table for this quiz
db.prepare('DELETE FROM performance WHERE quiz_id = ?').run(quizId);
const insertPerf = db.prepare(`
  INSERT INTO performance (id, user_id, quiz_id, topic, total_questions, correct_answers, accuracy, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
`);
const quiz = db.prepare('SELECT user_id FROM quizzes WHERE id = ?').get(quizId) as any;
if (quiz) {
  for (const [topic, st] of Object.entries(topicStats)) {
    const acc = Math.round((st.correct / st.total) * 1000) / 10;
    insertPerf.run(crypto.randomUUID(), quiz.user_id, quizId, topic, st.total, st.correct, acc);
  }
}

console.log('--- DATABASE REPAIR COMPLETE! ---');
