import { Router, Response } from 'express';
import crypto from 'node:crypto';
import { queryGet, queryAll, queryRun } from '../db/database.js';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.js';
import { evaluateQuizSubmission, normalizeAnswer, QuestionOption } from '../services/quizEvaluator.js';

export const quizRouter = Router();

function parseJsonSafe(val: any, fallback: any = []): any {
  if (typeof val !== 'string') return val ?? fallback;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

function parseOptionsToCanonical(rawOptions: any): QuestionOption[] {
  const parsed = parseJsonSafe(rawOptions, []);
  if (!Array.isArray(parsed)) return [];

  return parsed.map((opt: any, idx: number) => {
    if (typeof opt === 'object' && opt !== null && opt.id && opt.text !== undefined) {
      return { id: String(opt.id).toUpperCase(), text: String(opt.text).trim() };
    }
    const str = String(opt).trim();
    const match = str.match(/^(?:[\(\[]?([A-Da-d1-4])[\)\]][\.\:\-]?\s*|[A-Da-d1-4][\.\)\:\-]\s+)(.*)/);
    if (match) {
      const letter = match[1].toUpperCase();
      const mapped = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' }[letter] || letter;
      return { id: mapped, text: match[2].trim() };
    }
    const defaultLetter = String.fromCharCode(65 + idx);
    return { id: defaultLetter, text: str };
  });
}

// Create new quiz from a document
quizRouter.post('/', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const userId = req.user!.id;
    const { documentId, title, selectedQuestionIds } = req.body;

    if (!documentId) {
      res.status(400).json({ error: 'Document ID is required.' });
      return;
    }

    const doc = queryGet('SELECT * FROM documents WHERE id = ? AND user_id = ?', documentId, userId) as any;
    if (!doc) {
      res.status(404).json({ error: 'Document not found or unauthorized.' });
      return;
    }

    let questions = queryAll('SELECT * FROM questions WHERE document_id = ? ORDER BY question_number ASC', documentId) as any[];

    if (selectedQuestionIds && Array.isArray(selectedQuestionIds) && selectedQuestionIds.length > 0) {
      questions = questions.filter(q => selectedQuestionIds.includes(q.id));
    }

    if (questions.length === 0) {
      res.status(400).json({ error: 'No questions available to create quiz.' });
      return;
    }

    const quizId = crypto.randomUUID();
    const quizTitle = title ? title.trim() : `${doc.original_name.replace(/\.(pdf|docx)$/i, '')} Quiz`;

    queryRun(`
      INSERT INTO quizzes (
        id, user_id, document_id, title, quiz_type, total_questions, status
      ) VALUES (?, ?, ?, ?, 'standard', ?, 'in_progress')
    `, quizId, userId, documentId, quizTitle, questions.length);

    for (const q of questions) {
      queryRun(`
        INSERT INTO quiz_answers (id, quiz_id, question_id, correct_answer)
        VALUES (?, ?, ?, ?)
      `, crypto.randomUUID(), quizId, q.id, q.correct_answer);
    }

    res.status(201).json({
      quizId,
      title: quizTitle,
      totalQuestions: questions.length,
    });
  } catch (err: any) {
    console.error('[Quiz] Create error:', err);
    res.status(500).json({ error: 'Failed to create quiz.' });
  }
});

// List all user's quizzes
quizRouter.get('/', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const userId = req.user!.id;
    const quizzes = queryAll(`
      SELECT qz.*, doc.original_name as document_name
      FROM quizzes qz
      LEFT JOIN documents doc ON qz.document_id = doc.id
      WHERE qz.user_id = ?
      ORDER BY qz.created_at DESC
    `, userId);

    res.json({ quizzes });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch quizzes.' });
  }
});

// Practice Weak Areas
quizRouter.post('/practice-weak', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const userId = req.user!.id;

    const weakTopicRows = queryAll(`
      SELECT topic,
             SUM(correct_answers) * 1.0 / SUM(total_questions) as accuracy
      FROM performance
      WHERE user_id = ?
      GROUP BY topic
      HAVING accuracy < 0.65
    `, userId) as any[];

    const weakTopics = weakTopicRows.map(r => r.topic);

    const wrongQuestionIds = queryAll(`
      SELECT DISTINCT qa.question_id
      FROM quiz_answers qa
      JOIN quizzes qz ON qa.quiz_id = qz.id
      WHERE qz.user_id = ? AND qa.is_correct = 0
    `, userId).map((r: any) => r.question_id);

    const allUserQuestions = queryAll(`
      SELECT q.* FROM questions q
      JOIN documents d ON q.document_id = d.id
      WHERE d.user_id = ?
    `, userId) as any[];

    let targetQuestions = allUserQuestions.filter(q => 
      wrongQuestionIds.includes(q.id) || weakTopics.includes(q.topic)
    );

    if (targetQuestions.length === 0) {
      targetQuestions = allUserQuestions;
    }

    if (targetQuestions.length === 0) {
      res.status(400).json({ error: 'No questions available. Upload a document or take a quiz first.' });
      return;
    }

    const shuffled = [...targetQuestions].sort(() => 0.5 - Math.random()).slice(0, 15);

    const quizId = crypto.randomUUID();
    const quizTitle = 'Practice Weak Areas & Target Topics';

    queryRun(`
      INSERT INTO quizzes (
        id, user_id, document_id, title, quiz_type, total_questions, status
      ) VALUES (?, ?, ?, ?, 'weak_areas', ?, 'in_progress')
    `, quizId, userId, shuffled[0]?.document_id || null, quizTitle, shuffled.length);

    for (const q of shuffled) {
      queryRun(`
        INSERT INTO quiz_answers (id, quiz_id, question_id, correct_answer)
        VALUES (?, ?, ?, ?)
      `, crypto.randomUUID(), quizId, q.id, q.correct_answer);
    }

    res.status(201).json({
      quizId,
      title: quizTitle,
      totalQuestions: shuffled.length,
      weakTopicsTargeted: weakTopics,
    });
  } catch (err: any) {
    console.error('[Quiz] Practice weak error:', err);
    res.status(500).json({ error: 'Failed to generate weak areas quiz.' });
  }
});

// Retry Incorrect Questions from a specific completed quiz
quizRouter.post('/:id/retry-incorrect', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const userId = req.user!.id;
    const sourceQuizId = String(req.params.id);

    const sourceQuiz = queryGet('SELECT * FROM quizzes WHERE id = ? AND user_id = ?', sourceQuizId, userId) as any;
    if (!sourceQuiz) {
      res.status(404).json({ error: 'Source quiz not found.' });
      return;
    }

    const wrongAnswers = queryAll(`
      SELECT qa.question_id, q.*
      FROM quiz_answers qa
      JOIN questions q ON qa.question_id = q.id
      WHERE qa.quiz_id = ? AND qa.is_correct = 0
    `, sourceQuizId) as any[];

    if (wrongAnswers.length === 0) {
      res.status(400).json({ error: 'No incorrect questions found in this quiz! You scored 100%!' });
      return;
    }

    const quizId = crypto.randomUUID();
    const quizTitle = `Retry: ${sourceQuiz.title} (Missed Questions)`;

    queryRun(`
      INSERT INTO quizzes (
        id, user_id, document_id, title, quiz_type, total_questions, status
      ) VALUES (?, ?, ?, ?, 'retry_incorrect', ?, 'in_progress')
    `, quizId, userId, sourceQuiz.document_id, quizTitle, wrongAnswers.length);

    for (const q of wrongAnswers) {
      queryRun(`
        INSERT INTO quiz_answers (id, quiz_id, question_id, correct_answer)
        VALUES (?, ?, ?, ?)
      `, crypto.randomUUID(), quizId, q.id, q.correct_answer);
    }

    res.status(201).json({
      quizId,
      title: quizTitle,
      totalQuestions: wrongAnswers.length,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to create retry quiz.' });
  }
});

// Retake full quiz
quizRouter.post('/:id/retake', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const userId = req.user!.id;
    const sourceQuizId = String(req.params.id);

    const sourceQuiz = queryGet('SELECT * FROM quizzes WHERE id = ? AND user_id = ?', sourceQuizId, userId) as any;
    if (!sourceQuiz) {
      res.status(404).json({ error: 'Quiz not found.' });
      return;
    }

    const originalAnswers = queryAll(`
      SELECT question_id, correct_answer FROM quiz_answers WHERE quiz_id = ?
    `, sourceQuizId) as any[];

    const quizId = crypto.randomUUID();
    const quizTitle = `Retake: ${sourceQuiz.title.replace(/^Retake:\s*/i, '')}`;

    queryRun(`
      INSERT INTO quizzes (
        id, user_id, document_id, title, quiz_type, total_questions, status
      ) VALUES (?, ?, ?, ?, 'standard', ?, 'in_progress')
    `, quizId, userId, sourceQuiz.document_id, quizTitle, originalAnswers.length);

    for (const item of originalAnswers) {
      queryRun(`
        INSERT INTO quiz_answers (id, quiz_id, question_id, correct_answer)
        VALUES (?, ?, ?, ?)
      `, crypto.randomUUID(), quizId, item.question_id, item.correct_answer);
    }

    res.status(201).json({
      quizId,
      title: quizTitle,
      totalQuestions: originalAnswers.length,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to retake quiz.' });
  }
});

// Get quiz by ID for taking or viewing
quizRouter.get('/:id', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const userId = req.user!.id;
    const quizId = String(req.params.id);
    const quiz = queryGet('SELECT * FROM quizzes WHERE id = ? AND user_id = ?', quizId, userId) as any;
    if (!quiz) {
      res.status(404).json({ error: 'Quiz not found or unauthorized.' });
      return;
    }

    const answers = queryAll(`
      SELECT qa.id as answer_id, qa.user_answer, qa.is_marked_for_review,
             q.id as question_id, q.question_number, q.question_text, q.options,
             q.topic, q.difficulty, q.explanation, q.question_type as type,
             ${quiz.status === 'completed' ? 'qa.correct_answer, qa.is_correct' : "'' as correct_answer, 0 as is_correct"}
      FROM quiz_answers qa
      JOIN questions q ON qa.question_id = q.id
      WHERE qa.quiz_id = ?
      ORDER BY q.question_number ASC
    `, quiz.id).map((item: any) => {
      const canonicalOpts = parseOptionsToCanonical(item.options);
      let userAnsParsed = parseJsonSafe(item.user_answer, null);
      if (!userAnsParsed && item.user_answer) {
        userAnsParsed = item.user_answer;
      }
      return {
        ...item,
        options: canonicalOpts,
        user_answer: userAnsParsed,
        correct_answer: quiz.status === 'completed' ? parseJsonSafe(item.correct_answer, []) : [],
      };
    });

    res.json({
      quiz,
      questions: answers,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch quiz details.' });
  }
});

// Save progress while taking quiz
quizRouter.post('/:id/save-progress', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const userId = req.user!.id;
    const quizId = String(req.params.id);
    const { answers, timeSpentSeconds } = req.body;

    const quiz = queryGet('SELECT id, status FROM quizzes WHERE id = ? AND user_id = ?', quizId, userId) as any;
    if (!quiz) {
      res.status(404).json({ error: 'Quiz not found.' });
      return;
    }

    if (quiz.status === 'completed') {
      res.status(400).json({ error: 'Quiz has already been submitted.' });
      return;
    }

    if (timeSpentSeconds) {
      queryRun('UPDATE quizzes SET time_spent_seconds = ? WHERE id = ?', timeSpentSeconds, quizId);
    }

    if (answers && typeof answers === 'object') {
      for (const [qId, data] of Object.entries(answers)) {
        let val = typeof data === 'string' ? data : (data as any)?.user_answer || '';
        const marked = typeof data === 'object' && (data as any)?.marked ? 1 : 0;
        const serializedVal = typeof val === 'object' ? JSON.stringify(val) : String(val);

        queryRun(`
          UPDATE quiz_answers
          SET user_answer = ?,
              is_marked_for_review = ?
          WHERE quiz_id = ? AND question_id = ?
        `, serializedVal, marked, quizId, qId);
      }
    }

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to save quiz progress.' });
  }
});

// Submit Quiz and evaluate deterministically
quizRouter.post('/:id/submit', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const userId = req.user!.id;
    const quizId = String(req.params.id);
    const { answers = {}, timeSpentSeconds = 0 } = req.body;

    const quiz = queryGet('SELECT * FROM quizzes WHERE id = ? AND user_id = ?', quizId, userId) as any;
    if (!quiz) {
      res.status(404).json({ error: 'Quiz not found.' });
      return;
    }

    const questionsRows = queryAll(`
      SELECT q.id as questionId, q.question_number as questionNumber, q.question_text as questionText, q.options,
             qa.correct_answer as correctAnswer, q.topic, q.difficulty, q.explanation, q.question_type as type
      FROM quiz_answers qa
      JOIN questions q ON qa.question_id = q.id
      WHERE qa.quiz_id = ?
      ORDER BY q.question_number ASC
    `, quizId) as any[];

    const questionInputList = questionsRows.map(r => {
      const canonicalOpts = parseOptionsToCanonical(r.options);
      let parsedCorrect: string[] = [];
      try {
        const parsed = JSON.parse(r.correctAnswer);
        if (Array.isArray(parsed)) {
          parsedCorrect = parsed;
        } else {
          parsedCorrect = normalizeAnswer(r.correctAnswer, canonicalOpts);
        }
      } catch {
        parsedCorrect = normalizeAnswer(r.correctAnswer, canonicalOpts);
      }

      return {
        questionId: r.questionId,
        questionNumber: r.questionNumber,
        questionText: r.questionText,
        options: canonicalOpts,
        correctAnswer: parsedCorrect,
        topic: r.topic || '',
        difficulty: r.difficulty || '',
        explanation: r.explanation || '',
        type: (r.type as any) || 'single_choice',
      };
    });

    const evalResult = evaluateQuizSubmission(questionInputList, answers);

    for (const evaluated of evalResult.evaluatedQuestions) {
      queryRun(`
        UPDATE quiz_answers
        SET user_answer = ?,
            is_correct = ?
        WHERE quiz_id = ? AND question_id = ?
      `, JSON.stringify(evaluated.userAnswer), evaluated.isCorrect ? 1 : 0, quizId, evaluated.questionId);
    }

    const now = new Date().toISOString();
    queryRun(`
      UPDATE quizzes
      SET score = ?,
          percentage = ?,
          correct_count = ?,
          wrong_count = ?,
          unanswered_count = ?,
          time_spent_seconds = ?,
          status = 'completed',
          completed_at = ?
      WHERE id = ?
    `,
      evalResult.score,
      evalResult.percentage,
      evalResult.correctAnswers,
      evalResult.wrongAnswers,
      evalResult.unansweredQuestions,
      timeSpentSeconds,
      now,
      quizId
    );

    // Save topic performance records for analytics when topics are present
    for (const [topic, stats] of Object.entries(evalResult.topicBreakdown)) {
      if (!topic) continue;
      queryRun(`
        INSERT INTO performance (
          id, user_id, quiz_id, topic, total_questions, correct_answers, accuracy, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
        crypto.randomUUID(),
        userId,
        quizId,
        topic,
        stats.total,
        stats.correct,
        stats.accuracy,
        now
      );
    }

    res.json({
      success: true,
      quizId,
      score: evalResult.score,
      totalQuestions: evalResult.totalQuestions,
      answeredQuestions: evalResult.answeredQuestions,
      unansweredQuestions: evalResult.unansweredQuestions,
      percentage: evalResult.percentage,
      correctCount: evalResult.correctAnswers,
      wrongCount: evalResult.wrongAnswers,
      unansweredCount: evalResult.unansweredQuestions,
      topicBreakdown: evalResult.topicBreakdown,
    });
  } catch (err: any) {
    console.error('[Quiz] Submit error:', err);
    res.status(500).json({ error: 'Failed to submit and evaluate quiz.' });
  }
});

// Full Results & Question Review
quizRouter.get('/:id/results', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const userId = req.user!.id;
    const quizId = String(req.params.id);

    const quiz = queryGet('SELECT * FROM quizzes WHERE id = ? AND user_id = ?', quizId, userId) as any;
    if (!quiz) {
      res.status(404).json({ error: 'Quiz not found.' });
      return;
    }

    const questionReview = queryAll(`
      SELECT qa.id as answer_id, qa.user_answer, qa.correct_answer, qa.is_correct, qa.is_marked_for_review,
             q.id as question_id, q.question_number, q.question_text, q.options,
             q.topic, q.difficulty, q.explanation, q.question_type as type
      FROM quiz_answers qa
      JOIN questions q ON qa.question_id = q.id
      WHERE qa.quiz_id = ?
      ORDER BY q.question_number ASC
    `, quizId).map((item: any) => {
      const canonicalOpts = parseOptionsToCanonical(item.options);
      let userAns = parseJsonSafe(item.user_answer, []);
      if (!Array.isArray(userAns)) {
        userAns = userAns ? [String(userAns)] : [];
      }

      let correctAns = parseJsonSafe(item.correct_answer, []);
      if (!Array.isArray(correctAns) || correctAns.length === 0) {
        correctAns = normalizeAnswer(item.correct_answer, canonicalOpts);
      }

      return {
        ...item,
        options: canonicalOpts,
        user_answer: userAns,
        correct_answer: correctAns,
      };
    });

    const topicStats = queryAll(`
      SELECT topic, total_questions as total, correct_answers as correct, accuracy
      FROM performance
      WHERE quiz_id = ?
    `, quizId);

    res.json({
      quiz,
      questions: questionReview,
      topics: topicStats,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch quiz results.' });
  }
});

// Delete quiz
quizRouter.delete('/:id', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const quizId = String(req.params.id);
    const result = queryRun('DELETE FROM quizzes WHERE id = ? AND user_id = ?', quizId, req.user!.id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Quiz not found or unauthorized.' });
      return;
    }
    res.json({ success: true, message: 'Quiz deleted.' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete quiz.' });
  }
});
