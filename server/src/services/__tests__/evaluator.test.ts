import { normalizeAnswer, evaluateQuizSubmission, QuestionOption } from '../quizEvaluator.js';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion Failed: ${message}`);
  }
}

console.log('--- RUNNING QUIZ EVALUATION TEST SUITE ---');

const options: QuestionOption[] = [
  { id: 'A', text: 'Correlation' },
  { id: 'B', text: 'Position' },
  { id: 'C', text: 'Color' },
  { id: 'D', text: 'Shape' },
];

// Test 1: Normalizing various DOCX answer representations to ["A"]
const docxAnswerFormats = [
  'A',
  'a',
  '(A)',
  '(a)',
  'A.',
  'Option A',
  'A. Correlation',
  '(a) Correlation',
  'Correlation',
  ['A'],
  '["A"]',
];

for (const raw of docxAnswerFormats) {
  const normalized = normalizeAnswer(raw, options);
  console.log(`Normalizing "${JSON.stringify(raw)}" ->`, normalized);
  assert(
    normalized.length === 1 && normalized[0] === 'A',
    `Expected "${JSON.stringify(raw)}" to normalize to ["A"], but got ${JSON.stringify(normalized)}`
  );
}

// Test 2: Full Evaluation on the Aesthetic Question
const question = {
  questionId: 'q-aesthetic-1',
  questionNumber: 1,
  questionText: 'Which of the following is NOT an aesthetic used in data visualization? [L1 - Remember]',
  options,
  correctAnswer: '(a) Correlation',
  topic: 'General Concepts',
  type: 'single_choice' as const,
};

// Case A: User selects 'A' -> true
{
  const result = evaluateQuizSubmission([question], { 'q-aesthetic-1': 'A' });
  assert(result.evaluatedQuestions[0].isCorrect === true, 'User "A" must be correct');
  assert(result.score === 1, 'Score must be 1');
  assert(result.percentage === 100, 'Percentage must be 100%');
}

// Case B: User selects 'Correlation' -> true
{
  const result = evaluateQuizSubmission([question], { 'q-aesthetic-1': 'Correlation' });
  assert(result.evaluatedQuestions[0].isCorrect === true, 'User "Correlation" must be correct');
}

// Case C: User selects 'B' -> false
{
  const result = evaluateQuizSubmission([question], { 'q-aesthetic-1': 'B' });
  assert(result.evaluatedQuestions[0].isCorrect === false, 'User "B" must be incorrect');
  assert(result.wrongAnswers === 1, 'Wrong answers must be 1');
}

// Case D: User selects 'D' -> false
{
  const result = evaluateQuizSubmission([question], { 'q-aesthetic-1': 'D' });
  assert(result.evaluatedQuestions[0].isCorrect === false, 'User "D" must be incorrect');
  assert(result.wrongAnswers === 1, 'Wrong answers must be 1');
}

// Case E: Unanswered -> false, unanswered count = 1, wrong = 0
{
  const result = evaluateQuizSubmission([question], {});
  assert(result.evaluatedQuestions[0].isCorrect === false, 'Unanswered must be incorrect');
  assert(result.unansweredQuestions === 1, 'Unanswered count must be 1');
  assert(result.wrongAnswers === 0, 'Wrong count must be 0 for unanswered');
}

// Test 3: Step 15 — Important Question 95 Test
const q95Options: QuestionOption[] = [
  { id: 'A', text: 'The best design' },
  { id: 'B', text: 'Perfectly fine' },
  { id: 'C', text: 'Consistent' },
  { id: 'D', text: 'Inconsistent / misleading – a sequential legend implies order among nominal groups; a qualitative legend should be used' },
];

const docxAnswerQ95 = '(d) Inconsistent / misleading - a sequential legend implies order among nominal groups; a qualitative legend should be used';
const normalizedQ95 = normalizeAnswer(docxAnswerQ95, q95Options);
assert(
  normalizedQ95.length === 1 && normalizedQ95[0] === 'D',
  `Q95 docx answer must normalize to ["D"], got: ${JSON.stringify(normalizedQ95)}`
);

const question95 = {
  questionId: 'q-95',
  questionNumber: 95,
  questionText: 'A figure uses colour for group AND a sequential-style legend labelled with the group names. Evaluate the consistency.',
  options: q95Options,
  correctAnswer: normalizedQ95,
  topic: 'General Concepts',
  type: 'single_choice' as const,
};

// Case 95-A: User selects D -> CORRECT
{
  const result = evaluateQuizSubmission([question95], { 'q-95': 'D' });
  assert(result.evaluatedQuestions[0].isCorrect === true, 'User selecting D for Question 95 must be CORRECT');
  assert(result.score === 1, 'Score must be 1');
  assert(result.percentage === 100, 'Percentage must be 100%');
}

// Case 95-B: User selects Inconsistent full text -> CORRECT
{
  const result = evaluateQuizSubmission([question95], { 'q-95': 'Inconsistent / misleading – a sequential legend implies order among nominal groups; a qualitative legend should be used' });
  assert(result.evaluatedQuestions[0].isCorrect === true, 'User selecting full text for Question 95 must be CORRECT');
}

// Case 95-C: User selects A -> INCORRECT
{
  const result = evaluateQuizSubmission([question95], { 'q-95': 'A' });
  assert(result.evaluatedQuestions[0].isCorrect === false, 'User selecting A for Question 95 must be INCORRECT');
  assert(result.score === 0, 'Score must be 0');
}

// Test 4: Code options with special characters (cmap='viridis')
const codeOptions: QuestionOption[] = [
  { id: 'A', text: "cmap='jet'" },
  { id: 'B', text: "cmap='hsv'" },
  { id: 'C', text: "cmap='Set1'" },
  { id: 'D', text: "cmap='viridis'" },
];

const codeNorm = normalizeAnswer("(d) cmap='viridis'", codeOptions);
assert(codeNorm.length === 1 && codeNorm[0] === 'D', `Code option must normalize to ["D"], got: ${JSON.stringify(codeNorm)}`);

const codeFullTextNorm = normalizeAnswer("cmap='viridis'", codeOptions);
assert(codeFullTextNorm.length === 1 && codeFullTextNorm[0] === 'D', `Code full text must normalize to ["D"], got: ${JSON.stringify(codeFullTextNorm)}`);

console.log('\n ALL TEST CASES PASSED SUCCESSFULLY (INCLUDING STEP 15 QUESTION 95)!');
