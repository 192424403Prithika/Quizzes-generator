export interface QuestionOption {
  id: string; // 'A', 'B', 'C', 'D'
  text: string;
}

export interface QuestionEvaluationInput {
  questionId: string;
  questionNumber: number;
  questionText: string;
  options: QuestionOption[];
  correctAnswer: string[] | string;
  userAnswer?: string | string[] | null;
  topic: string;
  difficulty?: string;
  explanation?: string;
  type?: 'single_choice' | 'multiple_choice' | 'true_false';
}

export interface EvaluatedQuestionResult {
  questionId: string;
  questionNumber: number;
  questionText: string;
  options: QuestionOption[];
  userAnswer: string[];
  correctAnswer: string[];
  isCorrect: boolean;
  topic: string;
  difficulty: string;
  explanation: string;
  type: 'single_choice' | 'multiple_choice' | 'true_false';
}

export interface QuizEvaluationSummary {
  totalQuestions: number;
  answeredQuestions: number;
  unansweredQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  score: number;
  percentage: number;
  evaluatedQuestions: EvaluatedQuestionResult[];
  topicBreakdown: Record<string, { total: number; correct: number; accuracy: number }>;
}

/**
 * Normalizes any raw answer (letter, letter with prefix, text, array)
 * into a canonical array of Option IDs: e.g. ["A"], ["B"], ["A", "C"].
 *
 * Supported formats:
 * - "A", "a", "(A)", "(a)", "A.", "Option A" -> ["A"]
 * - "A. Correlation", "(a) Correlation", "A) Correlation" -> ["A"]
 * - "Correlation" -> matches options[].text -> ["A"]
 * - ["A", "C"] -> ["A", "C"]
 * - '["A"]' (JSON string) -> ["A"]
 */
export function normalizeAnswer(
  rawAnswer: any,
  options: QuestionOption[] = []
): string[] {
  if (rawAnswer === null || rawAnswer === undefined || rawAnswer === '') {
    return [];
  }

  // Handle JSON string array e.g. '["A"]'
  if (typeof rawAnswer === 'string' && rawAnswer.trim().startsWith('[') && rawAnswer.trim().endsWith(']')) {
    try {
      const parsed = JSON.parse(rawAnswer);
      if (Array.isArray(parsed)) {
        return parsed.flatMap(item => normalizeAnswer(item, options));
      }
    } catch {
      // Not valid JSON, continue with string handling
    }
  }

  // If already an array, normalize each item and deduplicate
  if (Array.isArray(rawAnswer)) {
    const ids = rawAnswer.flatMap(item => normalizeAnswer(item, options));
    return Array.from(new Set(ids));
  }

  let str = String(rawAnswer).trim();
  if (!str) return [];

  // Strip leading answer labels like "Answer:", "Correct Answer:", "Ans:", "Key:"
  str = str.replace(/^(?:correct\s+answers?|correct\s+options?|answers?|ans|keys?)\s*[:\-]?\s*/i, '').trim();

  // 1. Direct single letter alone:
  // e.g. 'A', 'a', '(A)', '(a)', 'A.', 'A)', '[A]', 'Option A', 'Option (a)'
  const letterOnlyMatch = str.match(/^(?:option\s+)?[\(\[\{]?([a-dA-D1-4])[\)\]\}]?[\.\:\-\s]*$/i);
  if (letterOnlyMatch) {
    const letter = letterOnlyMatch[1].toUpperCase();
    const mapped = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' }[letter] || letter;
    return [mapped];
  }

  // 2. Explicit letter prefix followed by text or code:
  // e.g. '(a) Correlation', '(d) Inconsistent / misleading...', '[b] FIFO', 'A. Correlation', 'A) Correlation', 'Option A: Correlation'
  const parenthesizedPrefixMatch = str.match(/^[\(\[\{]([a-dA-D1-4])[\)\]\}][\.\:\-]?\s*(.*)$/i);
  if (parenthesizedPrefixMatch) {
    const letter = parenthesizedPrefixMatch[1].toUpperCase();
    const mapped = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' }[letter] || letter;
    return [mapped];
  }

  const optionWordPrefixMatch = str.match(/^option\s+([a-dA-D1-4])[\.\:\)\-]?\s*(.*)$/i);
  if (optionWordPrefixMatch) {
    const letter = optionWordPrefixMatch[1].toUpperCase();
    const mapped = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' }[letter] || letter;
    return [mapped];
  }

  const punctuatedPrefixMatch = str.match(/^([a-dA-D1-4])[\.\:\)\-]\s+(.*)$/i);
  if (punctuatedPrefixMatch) {
    const letter = punctuatedPrefixMatch[1].toUpperCase();
    const mapped = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' }[letter] || letter;
    return [mapped];
  }

  // 3. True multiple answers (e.g. "A, C" or "A and C" or "A, B, D")
  // Only split if all parts look like option tokens to avoid splitting descriptive sentences
  if (str.includes(',') || str.includes(';') || /\b(?:and)\b/i.test(str)) {
    const parts = str.split(/[,;]|\band\b/i).map(p => p.trim()).filter(Boolean);
    const allTokensLookLikeOptions = parts.length > 1 && parts.every(p =>
      /^(?:option\s+)?[\(\[\{]?[a-dA-D1-4][\)\]\}]?[\.\:\-]?$/i.test(p)
    );
    if (allTokensLookLikeOptions) {
      const multi = parts.flatMap(p => normalizeAnswer(p, options));
      if (multi.length > 0) {
        return Array.from(new Set(multi));
      }
    }
  }

  // 4. Exact match against option texts (case-insensitive, normalizing dashes/quotes/spaces)
  const normInput = normalizeTextOnly(str);
  for (const opt of options) {
    const normOpt = normalizeTextOnly(opt.text);
    if (normInput === normOpt && normInput.length > 0) {
      return [opt.id];
    }
  }

  // 5. Match by stripping all non-alphanumeric chars (handles punctuation differences like dashes and semicolons)
  const alphaInput = normInput.replace(/[^a-z0-9]/g, '');
  if (alphaInput.length > 3) {
    for (const opt of options) {
      const alphaOpt = normalizeTextOnly(opt.text).replace(/[^a-z0-9]/g, '');
      if (alphaInput === alphaOpt) {
        return [opt.id];
      }
    }
  }

  // 6. Substring match fallback: sort options by text length descending so longer, more specific options match first
  const sortedOptions = [...options].sort((a, b) => b.text.length - a.text.length);
  for (const opt of sortedOptions) {
    const normOpt = normalizeTextOnly(opt.text);
    if (normOpt.length > 6 && normInput.length > 6) {
      // Word boundary match or substantial start match
      if (normInput.startsWith(normOpt) || normOpt.startsWith(normInput)) {
        return [opt.id];
      }
      const alphaOpt = normOpt.replace(/[^a-z0-9]/g, '');
      if (alphaOpt.length > 10 && (alphaInput.includes(alphaOpt) || alphaOpt.includes(alphaInput))) {
        return [opt.id];
      }
    }
  }

  return [];
}

function normalizeTextOnly(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u2010-\u2015\u2212]/g, '-') // normalize unicode dashes to standard hyphen
    .replace(/[\u2018\u2019]/g, "'") // normalize curly single quotes
    .replace(/[\u201C\u201D]/g, '"') // normalize curly double quotes
    .replace(/^[\(\[\{]?[a-d1-4][\)\]\}][\.\:\-]?\s*/i, '') // strip leading option badge if present
    .replace(/^(?:option\s+)?[a-d1-4][\.\:\)\-]\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Deterministically evaluates a quiz submission against authoritative answers from the DOCX.
 */
export function evaluateQuizSubmission(
  questions: QuestionEvaluationInput[],
  submittedAnswers: Record<string, any> // questionId -> userAnswer (e.g. "A" or ["A"] or "Correlation")
): QuizEvaluationSummary {
  let correctAnswers = 0;
  let wrongAnswers = 0;
  let answeredQuestions = 0;
  let unansweredQuestions = 0;

  const evaluatedQuestions: EvaluatedQuestionResult[] = [];
  const topicStats: Record<string, { total: number; correct: number }> = {};

  console.log('\n================== QUIZ EVALUATION START ==================');

  for (const q of questions) {
    const rawUserAnswer = submittedAnswers[q.questionId];
    const qType: 'single_choice' | 'multiple_choice' | 'true_false' = q.type || 'single_choice';

    // Normalize both correct answer and user answer to canonical IDs
    const normalizedCorrect = normalizeAnswer(q.correctAnswer, q.options);
    const normalizedUser = normalizeAnswer(rawUserAnswer, q.options);

    const isAnswered = normalizedUser.length > 0;
    if (isAnswered) {
      answeredQuestions++;
    } else {
      unansweredQuestions++;
    }

    let isCorrect = false;

    if (isAnswered && normalizedCorrect.length > 0) {
      if (qType === 'multiple_choice') {
        const sortedUser = [...normalizedUser].sort();
        const sortedCorrect = [...normalizedCorrect].sort();
        isCorrect =
          sortedUser.length === sortedCorrect.length &&
          sortedUser.every((val, idx) => val === sortedCorrect[idx]);
      } else {
        // single_choice or true_false: exactly compare option IDs
        isCorrect = normalizedUser[0] === normalizedCorrect[0];
      }
    }

    if (isAnswered) {
      if (isCorrect) {
        correctAnswers++;
      } else {
        wrongAnswers++;
      }
    }

    const topic = (q.topic || '').trim();
    if (topic) {
      if (!topicStats[topic]) {
        topicStats[topic] = { total: 0, correct: 0 };
      }
      topicStats[topic].total++;
      if (isCorrect) {
        topicStats[topic].correct++;
      }
    }

    // MANDATORY EVALUATION LOG
    console.log(`\nQUESTION NUMBER: ${q.questionNumber}`);
    console.log(`QUESTION TEXT: ${q.questionText}`);
    console.log(`OPTIONS: ${q.options.map(o => `${o.id}: ${o.text}`).join(' | ')}`);
    console.log(`DOCX ANSWER: ${JSON.stringify(q.correctAnswer)}`);
    console.log(`NORMALIZED CORRECT ANSWER: ${JSON.stringify(normalizedCorrect)}`);
    console.log(`USER ANSWER: ${JSON.stringify(rawUserAnswer)}`);
    console.log(`NORMALIZED USER ANSWER: ${JSON.stringify(normalizedUser)}`);
    console.log(`QUESTION TYPE: ${qType}`);
    console.log(`IS CORRECT: ${isCorrect ? 'TRUE' : 'FALSE'}`);

    evaluatedQuestions.push({
      questionId: q.questionId,
      questionNumber: q.questionNumber,
      questionText: q.questionText,
      options: q.options,
      userAnswer: normalizedUser,
      correctAnswer: normalizedCorrect,
      isCorrect,
      topic,
      difficulty: q.difficulty || '',
      explanation: q.explanation || '',
      type: qType,
    });
  }

  const totalQuestions = questions.length;
  const score = correctAnswers;
  const percentage = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 1000) / 10 : 0;

  console.log('\n================== EVALUATION SUMMARY ==================');
  console.log(`Total Questions: ${totalQuestions}`);
  console.log(`Answered Questions: ${answeredQuestions}`);
  console.log(`Unanswered Questions: ${unansweredQuestions}`);
  console.log(`Correct Answers: ${correctAnswers}`);
  console.log(`Wrong Answers: ${wrongAnswers}`);
  console.log(`Score: ${score} / ${totalQuestions} (${percentage}%)`);
  console.log('========================================================\n');

  const topicBreakdown: Record<string, { total: number; correct: number; accuracy: number }> = {};
  for (const [topic, stats] of Object.entries(topicStats)) {
    topicBreakdown[topic] = {
      total: stats.total,
      correct: stats.correct,
      accuracy: stats.total > 0 ? Math.round((stats.correct / stats.total) * 1000) / 10 : 0,
    };
  }

  return {
    totalQuestions,
    answeredQuestions,
    unansweredQuestions,
    correctAnswers,
    wrongAnswers,
    score,
    percentage,
    evaluatedQuestions,
    topicBreakdown,
  };
}
