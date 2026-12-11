import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parsePdfBuffer, parseQuestionsFromCleanedPdfText } from '../pdfParser.js';

const SAMPLE_Q_PREFIX_TEXT = [
  'Q1. While checking the numerical behaviour of a training run,',
  'an engineer sees value',
  '6',
  'in logs. What output does it produce?',
  '(A) -1',
  '(B) 0',
  '(C) 0.5',
  '(D) 1',
  'Answer: (B) 0',
  'Q2. A convolution layer has 3 input channels and 8 filters of size 3 × 3,',
  'each with a bias. Count parameters.',
  '(A) 216',
  '(B) 224',
  '(C) 220',
  '(D) 232',
  'Answer: (B) 224',
  'Q3. Broken question without options',
].join('\n');

const SAMPLE_STYLE1_TEXT = [
  '1. One source has daily sales and another has weekly sales.',
  'A. 11.1 units',
  'B. 78 units',
  'C. 15 units',
  'D. 70 units',
  'Answer: B',
  '2. What is the predicted price?',
  'A) 50 lakhs',
  'B) 60 lakhs',
  'C) 100 lakhs',
  'D) 110 lakhs',
  'Answer: B - 60 lakhs',
  'Question ID: 4139',
].join('\n');

const SAMPLE_STYLE2_TEXT = [
  '1. What is the complexity of binary search?',
  'A. O(n)',
  'B. O(log n)',
  'C. O(n^2)',
  'D. O(1)',
  '2. Which data structure uses FIFO?',
  'A. Stack',
  'B. Queue',
  'C. Tree',
  'D. Graph',
  '--- Answer Key ---',
  '1. B   2. B',
].join('\n');

async function runTests() {
  console.log('--- RUNNING PDF PARSER UNIT & ACCEPTANCE TESTS ---');

  // Unit test 1: Q<n>. + (A)-(D), stray number preservation, failed block capture, empty topic/difficulty
  const unitResult = parseQuestionsFromCleanedPdfText(SAMPLE_Q_PREFIX_TEXT);
  assert.equal(unitResult.simpleQuestions.length, 2, 'Should parse 2 valid questions');
  assert.equal(unitResult.failedBlocks.length, 1, 'Should record 1 failed block');
  assert.equal(unitResult.failedBlocks[0].questionNumber, 3);
  assert.ok(unitResult.simpleQuestions[0].question.includes('value 6 in logs'), 'Stray number 6 must stay inside Q1');
  assert.equal(unitResult.questions[0].topic, '', 'PDF parser should not invent topic');
  assert.equal(unitResult.questions[0].difficulty, '', 'PDF parser should not invent difficulty');

  // Unit test 2: Style 1 (`1.` + `A.` / `A)` + `Answer: B` / `Answer: B - text` + `Question ID`)
  const style1Result = parseQuestionsFromCleanedPdfText(SAMPLE_STYLE1_TEXT);
  assert.equal(style1Result.simpleQuestions.length, 2);
  assert.equal(style1Result.matchingAnswersCount, 2);
  assert.equal(style1Result.simpleQuestions[0].answer, 'B');
  assert.equal(style1Result.simpleQuestions[1].answer, 'B');
  assert.equal(style1Result.simpleQuestions[1].options[3], '110 lakhs');

  // Unit test 3: Style 2 (Separate Answer Key)
  const style2Result = parseQuestionsFromCleanedPdfText(SAMPLE_STYLE2_TEXT);
  assert.equal(style2Result.simpleQuestions.length, 2);
  assert.equal(style2Result.matchingAnswersCount, 2);
  assert.equal(style2Result.simpleQuestions[0].answer, 'B');
  assert.equal(style2Result.simpleQuestions[1].answer, 'B');

  // Acceptance tests against user PDFs if accessible
  const dlPdfPath = 'C:/Users/prith/Downloads/Deep_Learning_CSA47_Questions_with_Answers.pdf';
  if (fs.existsSync(dlPdfPath)) {
    const result = await parsePdfBuffer(fs.readFileSync(dlPdfPath));

    assert.equal(result.simpleQuestions.length, 180, 'Expected exactly 180 questions');
    assert.equal(result.matchingAnswersCount, 180, 'Expected all 180 questions to have matching answers');
    assert.equal(result.failedBlocks.length, 0, 'Expected 0 failed blocks');

    for (let i = 0; i < 180; i++) {
      const item = result.simpleQuestions[i];
      const q = result.questions[i];
      assert.equal(item.id, i + 1, `Expected sequential id ${i + 1}`);
      assert.equal(item.options.length, 4, `Q${item.id} should have 4 options`);
      assert.ok(item.options.every((opt) => opt.length > 0), `Q${item.id} options must be non-empty`);
      assert.ok(['A', 'B', 'C', 'D'].includes(item.answer || ''), `Q${item.id} answer must be A-D`);
      assert.ok(!/^\d+$/.test(item.question), `Q${item.id} text must not be just a number`);
      assert.ok(!/\bPage \d+\b/.test(item.question), `Q${item.id} text must not contain Page N`);
      assert.ok(item.options.every((opt) => !/\bPage \d+\b/.test(opt)), `Q${item.id} options must not contain Page N`);
      assert.equal(q.topic, '', `Q${item.id} topic should be empty`);
      assert.equal(q.difficulty, '', `Q${item.id} difficulty should be empty`);
    }

    const q1 = result.simpleQuestions[0];
    assert.ok(q1.question.startsWith('While checking the numerical behaviour'));
    assert.ok(q1.question.endsWith('What output does it produce?'));
    assert.deepEqual(q1.options, ['-1', '0', '0.5', '1']);
    assert.equal(q1.answer, 'B');

    const q2 = result.simpleQuestions[1];
    assert.deepEqual(q2.options, ['216', '224', '220', '232']);
    assert.equal(q2.answer, 'B');

    const q5 = result.simpleQuestions[4];
    assert.deepEqual(q5.options, ['8 × 8', '9 × 9', '12 × 12', '10 × 10']);
    assert.equal(q5.answer, 'D');

    console.log('All 180-question Deep Learning PDF acceptance assertions PASSED.');
  }

  for (const dsaPath of [
    'C:/Users/prith/Downloads/DSA04 MCQs - Style 1 Inline Answers.pdf',
    'C:/Users/prith/Downloads/DSA04_Fundamentals_of_Data_Science_MCQs.pdf',
  ]) {
    if (fs.existsSync(dsaPath)) {
      const result = await parsePdfBuffer(fs.readFileSync(dsaPath));
      assert.equal(result.simpleQuestions.length, 180, `Expected 180 questions in ${dsaPath}`);
      assert.equal(result.matchingAnswersCount, 180, `Expected 180 answers in ${dsaPath}`);
      assert.equal(result.failedBlocks.length, 0, `Expected 0 failed blocks in ${dsaPath}`);
      for (let i = 0; i < 180; i++) {
        const item = result.simpleQuestions[i];
        assert.equal(item.id, i + 1);
        assert.equal(item.options.length, 4);
        assert.ok(item.options.every((o) => o.length > 0 && !/QUESTION BANK|Question ID|\bPage \d+\b/i.test(o)));
        assert.ok(!/QUESTION BANK|Question ID|\bPage \d+\b/i.test(item.question));
      }
      console.log(`All 180-question assertions PASSED for ${dsaPath}.`);
    }
  }
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
