import mammoth from 'mammoth';
import AdmZip from 'adm-zip';
import { inferTopic, inferDifficulty } from './topicClassifier.js';
import { normalizeAnswer, QuestionOption } from './quizEvaluator.js';

export interface DocumentBlock {
  type: 'paragraph' | 'table' | 'ordered_list';
  text: string;
  isHeading?: boolean;
  rows?: string[][];
  items?: string[];
}

export interface ParsedQuestion {
  id?: string;
  questionNumber: number;
  question: string;
  type: 'single_choice' | 'multiple_choice' | 'true_false';
  options: QuestionOption[];
  correctAnswer: string[]; // Canonical IDs e.g. ["D"]
  rawCorrectAnswer: string;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | '';
  explanation: string;
  confidence: 'high' | 'medium' | 'needs_review';
  answerSource: 'inline' | 'answer_key' | 'table' | 'sequential_answer_key' | 'full_text_match' | 'manual';
  answerConfidence: 'high' | 'medium' | 'low';
  answerStatus: 'verified' | 'needs_review';
  marks?: number;
}

export interface ParseResult {
  questions: ParsedQuestion[];
  rawText: string;
  totalFound: number;
  totalAnswerKeysFound: number;
  validOptionsCount: number;
  matchingAnswersCount: number;
  needsReviewCount: number;
  confidenceWarning: boolean;
  topicsFound: string[];
  intermediateBlocks?: DocumentBlock[];
}

/**
 * Parses a DOCX buffer using a complete document understanding approach:
 * 1. Converts DOCX to structured intermediate representation (paragraphs, headings, tables).
 * 2. Identifies question blocks without dropping questions 1-4 or conflating with options.
 * 3. Extracts answers from multiple possible sources (inline, table, separate key, option checkmarks).
 * 4. Correlates answers using question number as primary key.
 * 5. Strictly validates every question before finalizing.
 */
export async function parseDocxBuffer(buffer: Buffer): Promise<ParseResult> {
  // 1. Extract HTML to retain paragraph order and table matrices
  const mammothHtml = await mammoth.convertToHtml({ buffer });
  const blocks = parseHtmlToBlocks(mammothHtml.value);

  // Also extract plain raw text for fallback/logging
  const mammothRaw = await mammoth.extractRawText({ buffer });
  const rawText = mammothRaw.value;

  console.log(`\n================== DOCX DOCUMENT ANALYSIS ==================`);
  console.log(`Total intermediate blocks: ${blocks.length}`);
  const tableCount = blocks.filter(b => b.type === 'table').length;
  console.log(`Tables detected: ${tableCount}`);

  // 2. Identify separate answer key sections and tables
  const { answerKeyMap, answerKeySectionStartIndex } = analyzeDocumentAnswerKeys(blocks, rawText);
  console.log(`Separate / Table Answer keys identified: ${answerKeyMap.size}`);

  // 3. Extract question blocks from document (up to the separate answer key section if any)
  const candidateBlocks = answerKeySectionStartIndex !== -1
    ? blocks.slice(0, answerKeySectionStartIndex)
    : blocks;

  let questions = extractQuestionsFromBlocks(candidateBlocks);

  // If candidateBlocks yielded 0 questions (e.g. format where answer key was at top or unusual layout),
  // fallback to scanning all blocks
  if (questions.length === 0) {
    questions = extractQuestionsFromBlocks(blocks);
  }

  // 4. Associate answers with questions using questionNumber as primary key
  const topicsSet = new Set<string>();
  let validOptionsCount = 0;
  let matchingAnswersCount = 0;
  let needsReviewCount = 0;
  let totalAnswerKeysFound = 0;

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const qNum = q.questionNumber;

    // A. Check if an external answer key exists for this question number (from table or separate key)
    if (answerKeyMap.has(qNum)) {
      const ext = answerKeyMap.get(qNum)!;
      totalAnswerKeysFound++;

      // If question had no inline answer, apply the external answer
      if (q.correctAnswer.length === 0) {
        q.rawCorrectAnswer = ext.raw;
        q.correctAnswer = normalizeAnswer(ext.raw, q.options);
        q.answerSource = ext.source;
        q.answerConfidence = ext.confidence;
      }
    } else if (q.correctAnswer.length > 0 || q.rawCorrectAnswer) {
      totalAnswerKeysFound++;
    }

    // B. If answer is still not resolved, try matching rawCorrectAnswer against options
    if (q.correctAnswer.length === 0 && q.rawCorrectAnswer) {
      q.correctAnswer = normalizeAnswer(q.rawCorrectAnswer, q.options);
      if (q.correctAnswer.length > 0) {
        q.answerSource = q.answerSource || 'inline';
        q.answerConfidence = 'high';
      }
    }

    // C. Clean question text and option texts
    q.question = q.question.trim();

    // D. Topic & difficulty inference (do not emit placeholder "General Concepts")
    if (!q.topic || q.topic === 'General' || q.topic === 'General Concepts') {
      const optTexts = q.options.map(o => o.text);
      const inferred = inferTopic(q.question, optTexts);
      q.topic = inferred === 'General Concepts' ? '' : inferred;
    }
    if (q.topic) {
      topicsSet.add(q.topic);
    }

    if (!q.difficulty) {
      const optTexts = q.options.map(o => o.text);
      q.difficulty = inferDifficulty(q.question, optTexts);
    }

    // E. Determine question type
    const optTexts = q.options.map(o => o.text);
    if (q.options.length === 2 && optTexts.some(o => /true/i.test(o)) && optTexts.some(o => /false/i.test(o))) {
      q.type = 'true_false';
    } else if (q.correctAnswer.length > 1 || /select all|choose all|which of the following are/i.test(q.question)) {
      q.type = 'multiple_choice';
    } else {
      q.type = 'single_choice';
    }

    // F. Validation checks
    const hasValidOptions = q.options.length >= 2;
    if (hasValidOptions) validOptionsCount++;

    const hasMatchingAnswer = q.correctAnswer.length > 0 &&
      q.correctAnswer.every(ansId => q.options.some(opt => opt.id === ansId));

    if (hasMatchingAnswer) {
      matchingAnswersCount++;
      q.answerStatus = 'verified';
      q.confidence = q.answerConfidence === 'low' ? 'medium' : 'high';
    } else {
      q.answerStatus = 'needs_review';
      q.confidence = 'needs_review';
      q.answerConfidence = 'low';
      needsReviewCount++;
    }

    // G. Mandatory detailed question log (Step 17)
    console.log(`\n--- QUESTION ${q.questionNumber} ---`);
    console.log(`Question: ${q.question.slice(0, 80)}${q.question.length > 80 ? '...' : ''}`);
    console.log(`Options: ${q.options.map(o => `${o.id}: ${o.text}`).join(' | ')}`);
    console.log(`Raw Answer: ${q.rawCorrectAnswer || '(none)'}`);
    console.log(`Normalized Answer: ${JSON.stringify(q.correctAnswer)}`);
    console.log(`Final Answer: ${q.correctAnswer.join(', ')}`);
    console.log(`Answer Source: ${q.answerSource}`);
    console.log(`Confidence: ${q.confidence}`);
  }

  // Filter out any empty fragments
  const validQuestions = questions.filter(q => q.options.length >= 2 || q.correctAnswer.length > 0);
  const confidenceWarning = needsReviewCount > 0 || validQuestions.length === 0;

  console.log('\n================== PARSER SUMMARY ==================');
  console.log(`Total questions detected: ${validQuestions.length}`);
  console.log(`Answer keys detected: ${totalAnswerKeysFound}`);
  console.log(`Answers successfully matched: ${matchingAnswersCount}`);
  console.log(`Questions requiring review: ${needsReviewCount}`);
  console.log('====================================================\n');

  return {
    questions: validQuestions,
    rawText,
    totalFound: validQuestions.length,
    totalAnswerKeysFound,
    validOptionsCount,
    matchingAnswersCount,
    needsReviewCount,
    confidenceWarning,
    topicsFound: Array.from(topicsSet),
    intermediateBlocks: blocks,
  };
}

/**
 * Converts mammoth HTML output into ordered document blocks (paragraphs & tables)
 */
export function parseHtmlToBlocks(html: string): DocumentBlock[] {
  const blocks: DocumentBlock[] = [];
  const blockRegex = /<(p|h[1-6]|table|ul|ol)(?:\s+[^>]*)?>([\s\S]*?)<\/\1>/gi;
  let match;

  while ((match = blockRegex.exec(html)) !== null) {
    const tag = match[1].toLowerCase();
    const content = match[2];

    if (tag === 'table') {
      const rows: string[][] = [];
      const trRegex = /<tr(?:\s+[^>]*)?>([\s\S]*?)<\/tr>/gi;
      let trMatch;
      while ((trMatch = trRegex.exec(content)) !== null) {
        const rowCells: string[] = [];
        const cellRegex = /<t[dh](?:\s+[^>]*)?>([\s\S]*?)<\/t[dh]>/gi;
        let tdMatch;
        while ((tdMatch = cellRegex.exec(trMatch[1])) !== null) {
          rowCells.push(cleanHtmlText(tdMatch[1]));
        }
        if (rowCells.some(Boolean)) {
          rows.push(rowCells);
        }
      }
      if (rows.length > 0) {
        blocks.push({
          type: 'table',
          text: rows.map(r => r.join(' | ')).join('\n'),
          rows,
        });
      }
    } else if (tag === 'ul' || tag === 'ol') {
      const liRegex = /<li(?:\s+[^>]*)?>([\s\S]*?)<\/li>/gi;
      const items: string[] = [];
      let liMatch;
      while ((liMatch = liRegex.exec(content)) !== null) {
        const liText = cleanHtmlText(liMatch[1]);
        if (liText) {
          items.push(liText);
        }
      }
      if (tag === 'ol' && items.length >= 2 && items.length <= 6) {
        blocks.push({ type: 'ordered_list', text: items.join('\n'), items });
      } else {
        for (const liText of items) {
          blocks.push({ type: 'paragraph', text: liText, isHeading: false });
        }
      }
    } else {
      const text = cleanHtmlText(content);
      if (text) {
        blocks.push({
          type: 'paragraph',
          text,
          isHeading: tag.startsWith('h'),
        });
      }
    }
  }

  return blocks;
}

function cleanHtmlText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\r/g, '')
    .trim();
}

/**
 * Extracts question blocks from paragraphs and tables.
 */
function extractQuestionsFromBlocks(blocks: DocumentBlock[]): ParsedQuestion[] {
  const questions: ParsedQuestion[] = [];

  // Question numbering: "1. ", "Q1. ", "Question 1:", "95. ", "Q95. ", "1) ", "Q1 — "
  // Require whitespace after the delimiter so decimal numbers like "1.2" are never matched.
  const questionStartRegex = /^(?:Q(?:uestion)?\s*(\d+)[:.]?\s+|(\d+)[\.\)\-—:]\s+)(.*)/i;

  // Options: "(a) ...", "A. ...", "A) ...", "[A] ...", "a. ..."
  // Strictly [A-Da-d] to never collide with question numbers 1-4!
  const optionRegex = /^(?:[\(\[]?([A-Da-d])[\)\]][\.\:\-]?\s*|([A-Da-d])[\.\)\:\-]\s+)(.*)/;

  // Explicit answer line: "Answer: (a) Correlation", "Correct Answer: D", "Ans: B"
  const answerLineRegex = /^(?:Correct\s+Answer|Correct\s+Option|Answer|Ans|Key)\s*[:\-—]\s*(.*)/i;

  // Inline answer markers in option text: "✓ Correct Answer", "(Correct Answer)", "[Correct]", "*Correct*"
  const inlineMarkerRegex = /(?:\s*[\(\[]?(?:✓|\*|✔)?\s*correct(?:\s+answer)?\s*[\)\]]?\s*|\s*✓\s*)/i;

  // Inline answer at end of an option line (e.g. "opt D Answer: (B) ...")
  const inlineAnswerTailRegex = /\s+((?:Correct\s+Answer|Correct\s+Option|Answer|Ans|Key)\s*[:\-—]\s*.*)$/i;

  // Separate Answer Key section headers (must start at line beginning and not be a question)
  const answerKeySectionHeaderRegex = /^\s*(?:[-–—=*#]+\s*)?(?:QUICK\s+)?(?:ANSWER\s+KEYS?|SOLUTIONS?|ANSWER\s+SHEET|CORRECT\s+ANSWERS?|CORRECT\s+OPTIONS?|MCQ\s+ANSWERS?)\b/i;

  let currentQuestion: Partial<ParsedQuestion> | null = null;

  for (const block of blocks) {
    if (block.type === 'table') {
      // Check if table contains full questions: | Q.No | Question | A | B | C | D | Answer |
      parseQuestionsFromTable(block.rows || [], questions);
      continue;
    }

    if (
      block.type === 'ordered_list' &&
      block.items &&
      currentQuestion &&
      (currentQuestion.options?.length ?? 0) === 0 &&
      !block.items.some((item) => {
        const firstLine = item.split(/\r?\n/)[0]?.trim() || '';
        return optionRegex.test(firstLine) || questionStartRegex.test(firstLine) || answerLineRegex.test(firstLine);
      })
    ) {
      const parsedOpts: QuestionOption[] = [];
      const trailingLines: string[] = [];

      block.items.forEach((itemText, idx) => {
        const itemLines = itemText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        const optParts: string[] = [];
        let hitTrailingAnswer = false;

        for (const itemLine of itemLines) {
          if (/^Page \d+$/i.test(itemLine)) continue;
          if (answerLineRegex.test(itemLine)) {
            hitTrailingAnswer = true;
          }
          if (hitTrailingAnswer) {
            trailingLines.push(itemLine);
          } else {
            optParts.push(itemLine);
          }
        }

        const optLetter = String.fromCharCode(65 + idx);
        let optText = optParts.join(' ').trim();
        const tailAnsMatch = optText.match(inlineAnswerTailRegex);
        if (tailAnsMatch) {
          trailingLines.push(tailAnsMatch[1].trim());
          optText = optText.slice(0, tailAnsMatch.index).trim();
        }
        if (inlineMarkerRegex.test(optText)) {
          optText = optText.replace(inlineMarkerRegex, '').trim();
          currentQuestion!.correctAnswer = [optLetter];
          currentQuestion!.rawCorrectAnswer = `${optLetter}. ${optText}`;
          currentQuestion!.answerSource = 'inline';
          currentQuestion!.answerConfidence = 'high';
        }
        parsedOpts.push({ id: optLetter, text: optText });
      });

      currentQuestion.options = parsedOpts;

      for (const tLine of trailingLines) {
        const ansMatch = tLine.match(answerLineRegex);
        if (ansMatch) {
          currentQuestion.rawCorrectAnswer = ansMatch[1].trim();
          currentQuestion.correctAnswer = normalizeAnswer(currentQuestion.rawCorrectAnswer, currentQuestion.options);
          currentQuestion.answerSource = 'inline';
          currentQuestion.answerConfidence = 'high';
        }
      }
      continue;
    }

    const lines = block.text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

    for (const line of lines) {
      if (/^Page \d+$/i.test(line)) continue;

      const optMatch = line.match(optionRegex);
      const qMatch = line.match(questionStartRegex);

      // Only check for Answer Key section header if the line is NOT an option and NOT a question
      if (!optMatch && !qMatch && answerKeySectionHeaderRegex.test(line)) {
        if (currentQuestion && currentQuestion.question) {
          finalizeQuestion(currentQuestion, questions);
          currentQuestion = null;
        }
        break;
      }

      // Question Start
      if (qMatch && !optMatch) {
        if (currentQuestion && currentQuestion.question) {
          finalizeQuestion(currentQuestion, questions);
        }

        const qNum = parseInt(qMatch[1] || qMatch[2], 10);
        const qText = qMatch[3] || '';

        currentQuestion = {
          questionNumber: qNum,
          question: qText,
          options: [],
          correctAnswer: [],
          rawCorrectAnswer: '',
          topic: '',
          explanation: '',
          confidence: 'high',
          type: 'single_choice',
          answerSource: 'inline',
          answerConfidence: 'high',
          answerStatus: 'verified',
        };
        continue;
      }

      if (!currentQuestion) continue;

      // Check for standalone Answer line
      const ansMatch = line.match(answerLineRegex);
      if (ansMatch) {
        currentQuestion.rawCorrectAnswer = ansMatch[1].trim();
        currentQuestion.correctAnswer = normalizeAnswer(currentQuestion.rawCorrectAnswer, currentQuestion.options);
        currentQuestion.answerSource = 'inline';
        currentQuestion.answerConfidence = 'high';
        continue;
      }

      // Check for Option line
      if (optMatch) {
        const optLetter = (optMatch[1] || optMatch[2]).toUpperCase();
        let optText = (optMatch[3] || '').trim();
        let tailAnswerRaw = '';
        const tailAnsMatch = optText.match(inlineAnswerTailRegex);
        if (tailAnsMatch) {
          const ansPart = tailAnsMatch[1].match(answerLineRegex);
          if (ansPart) {
            tailAnswerRaw = ansPart[1].trim();
          }
          optText = optText.slice(0, tailAnsMatch.index).trim();
        }

        // Check if option text contains inline "✓ Correct Answer"
        let isMarkedInline = false;
        if (inlineMarkerRegex.test(optText)) {
          isMarkedInline = true;
          optText = optText.replace(inlineMarkerRegex, '').trim();
        }

        currentQuestion.options = currentQuestion.options || [];
        currentQuestion.options.push({ id: optLetter, text: optText });

        if (tailAnswerRaw) {
          currentQuestion.rawCorrectAnswer = tailAnswerRaw;
          currentQuestion.correctAnswer = normalizeAnswer(tailAnswerRaw, currentQuestion.options);
          currentQuestion.answerSource = 'inline';
          currentQuestion.answerConfidence = 'high';
        } else if (isMarkedInline) {
          currentQuestion.correctAnswer = [optLetter];
          currentQuestion.rawCorrectAnswer = `${optLetter}. ${optText}`;
          currentQuestion.answerSource = 'inline';
          currentQuestion.answerConfidence = 'high';
        }
        continue;
      }

      // Continuation line
      if (currentQuestion.options && currentQuestion.options.length > 0) {
        const lastOpt = currentQuestion.options[currentQuestion.options.length - 1];
        lastOpt.text += ' ' + line;
      } else if (currentQuestion.question) {
        currentQuestion.question += ' ' + line;
      }
    }
  }

  if (currentQuestion && currentQuestion.question) {
    finalizeQuestion(currentQuestion, questions);
  }

  return questions;
}

function parseQuestionsFromTable(rows: string[][], questions: ParsedQuestion[]) {
  if (rows.length < 2) return;
  const header = rows[0].map(h => h.toLowerCase().trim());
  const qNumCol = header.findIndex(h => /^(?:q(?:uestion)?(?:\.?\s*no)?|no|\#)$/i.test(h));
  const qTextCol = header.findIndex(h => /^(?:question|problem|item)$/i.test(h));
  const optACol = header.findIndex(h => /^(?:option\s*a|a)$/i.test(h));
  const optBCol = header.findIndex(h => /^(?:option\s*b|b)$/i.test(h));
  const optCCol = header.findIndex(h => /^(?:option\s*c|c)$/i.test(h));
  const optDCol = header.findIndex(h => /^(?:option\s*d|d)$/i.test(h));
  const ansCol = header.findIndex(h => /^(?:answer|correct(?:\s+option)?|ans|key)$/i.test(h));

  if (qTextCol !== -1 && optACol !== -1 && optBCol !== -1) {
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      const qNum = qNumCol !== -1 ? parseInt(row[qNumCol], 10) : questions.length + 1;
      const qText = row[qTextCol]?.trim();
      if (!qText) continue;

      const options: QuestionOption[] = [
        { id: 'A', text: row[optACol]?.trim() || '' },
        { id: 'B', text: row[optBCol]?.trim() || '' },
      ];
      if (optCCol !== -1 && row[optCCol]) options.push({ id: 'C', text: row[optCCol].trim() });
      if (optDCol !== -1 && row[optDCol]) options.push({ id: 'D', text: row[optDCol].trim() });

      const rawAns = ansCol !== -1 ? row[ansCol]?.trim() : '';
      const canonicalAns = normalizeAnswer(rawAns, options);

      questions.push({
        questionNumber: isNaN(qNum) ? questions.length + 1 : qNum,
        question: qText,
        options,
        correctAnswer: canonicalAns,
        rawCorrectAnswer: rawAns,
        topic: 'General Concepts',
        difficulty: 'Medium',
        explanation: '',
        confidence: canonicalAns.length > 0 ? 'high' : 'needs_review',
        type: 'single_choice',
        answerSource: 'table',
        answerConfidence: canonicalAns.length > 0 ? 'high' : 'low',
        answerStatus: canonicalAns.length > 0 ? 'verified' : 'needs_review',
      });
    }
  }
}

function finalizeQuestion(q: Partial<ParsedQuestion>, list: ParsedQuestion[]) {
  if (!q.question) return;

  const options: QuestionOption[] = q.options || [];
  const rawCorrectAnswer = q.rawCorrectAnswer || '';
  const normalizedCorrect = q.correctAnswer && q.correctAnswer.length > 0
    ? q.correctAnswer
    : normalizeAnswer(rawCorrectAnswer, options);

  list.push({
    questionNumber: q.questionNumber || list.length + 1,
    question: q.question.trim(),
    options,
    correctAnswer: normalizedCorrect,
    rawCorrectAnswer,
    topic: q.topic?.trim() || '',
    difficulty: (q.difficulty as any) || '',
    explanation: q.explanation?.trim() || '',
    confidence: normalizedCorrect.length > 0 ? 'high' : 'needs_review',
    type: (q.type as any) || 'single_choice',
    answerSource: q.answerSource || 'inline',
    answerConfidence: q.answerConfidence || (normalizedCorrect.length > 0 ? 'high' : 'low'),
    answerStatus: normalizedCorrect.length > 0 ? 'verified' : 'needs_review',
  });
}

interface AnswerKeyEntry {
  raw: string;
  source: 'table' | 'answer_key' | 'sequential_answer_key';
  confidence: 'high' | 'medium' | 'low';
}

/**
 * Analyzes tables and separate answer sections to detect all authoritative answer keys.
 */
function analyzeDocumentAnswerKeys(
  blocks: DocumentBlock[],
  fullText: string
): { answerKeyMap: Map<number, AnswerKeyEntry>; answerKeySectionStartIndex: number } {
  const answerKeyMap = new Map<number, AnswerKeyEntry>();
  let answerKeySectionStartIndex = -1;

  // 1. Scan Table Blocks for Answer Keys
  // Supported cell formats: '1: B', 'Q1 — B', 'Q1: (a) L1', '1. (b)', '1 - B', 'Q1. Answer: B'
  const tableCellRegex = /(?:Q(?:uestion)?\s*)?(\d+)\s*[:\.\-—–]\s*(?:Answer:?\s*)?[\(\[\{]?([a-dA-D])[\)\]\}]?/gi;

  for (let bIdx = 0; bIdx < blocks.length; bIdx++) {
    const block = blocks[bIdx];
    if (block.type !== 'table' || !block.rows) continue;

    const rows = block.rows;

    // Check if table has headers: "Question" / "Answer" or "Q.No" / "Correct Option"
    let qCol = -1;
    let aCol = -1;
    if (rows.length > 1) {
      const header = rows[0].map(h => h.toLowerCase());
      qCol = header.findIndex(h => /^(?:q(?:uestion)?(?:\.?\s*no)?|no|\#)$/i.test(h));
      aCol = header.findIndex(h => /^(?:answer|correct(?:\s+option)?|ans|key)$/i.test(h));
    }

    if (qCol !== -1 && aCol !== -1) {
      for (let r = 1; r < rows.length; r++) {
        const qNum = parseInt(rows[r][qCol], 10);
        const ansRaw = rows[r][aCol]?.trim();
        const letterMatch = ansRaw?.match(/[\(\[\{]?([a-dA-D])[\)\]\}]?/);
        if (!isNaN(qNum) && letterMatch) {
          answerKeyMap.set(qNum, {
            raw: letterMatch[1].toUpperCase(),
            source: 'table',
            confidence: 'high',
          });
        }
      }
    } else {
      // Cell-based mapping (e.g. '1: B', 'Q1 — B', 'Q1: (a) L1')
      for (const row of rows) {
        for (const cell of row) {
          let match;
          while ((match = tableCellRegex.exec(cell)) !== null) {
            const qNum = parseInt(match[1], 10);
            const ansLetter = match[2].toUpperCase();
            if (!isNaN(qNum)) {
              answerKeyMap.set(qNum, {
                raw: ansLetter,
                source: 'table',
                confidence: 'high',
              });
            }
          }
        }
      }
    }
  }

  // 2. Scan for Text-based Separate Answer Key Section
  // Supported headings: "Answer Key", "Answers", "Correct Answers", "Solutions", "Answer Sheet", "MCQ Answers"
  const answerKeyHeadingRegex = /^\s*(?:QUICK\s+)?(?:ANSWER\s+KEYS?|SOLUTIONS?|ANSWER\s+SHEET|CORRECT\s+ANSWERS?|CORRECT\s+OPTIONS?|MCQ\s+ANSWERS?)\b/i;

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (block.type === 'paragraph' && !/^[A-Da-d][\.\)]/i.test(block.text) && answerKeyHeadingRegex.test(block.text)) {
      answerKeySectionStartIndex = i;
      break;
    }
  }

  if (answerKeySectionStartIndex !== -1) {
    const keyBlocks = blocks.slice(answerKeySectionStartIndex + 1);
    // Disallow numbers preceded by letters like BL3 or L4
    const keyItemRegex = /(?:^|[^\w])(?:Q(?:uestion)?\s*)?(\d+)\s*[\.\:\-—–]\s*(?:Answer:?\s*)?(.*)/i;
    const sequentialLetters: string[] = [];

    for (const kb of keyBlocks) {
      if (kb.type === 'table') continue; // Tables already processed above
      const lines = kb.text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

      for (const line of lines) {
        // Skip Bloom's taxonomy headings e.g. "BL3 – Apply", "Part B – BL4: Analyze"
        if (/^(?:BL\d|Part\s+[A-Z]|Bloom)/i.test(line)) continue;

        const itemMatch = line.match(keyItemRegex);
        if (itemMatch) {
          const qNum = parseInt(itemMatch[1], 10);
          const rawAns = itemMatch[2].trim();
          // Filter out bloom headings or non-answer words
          if (!isNaN(qNum) && rawAns && !/^(?:Apply|Analyze|Evaluate|Remember|Understand)\b/i.test(rawAns)) {
            // Don't overwrite higher-confidence table answer if already present
            if (!answerKeyMap.has(qNum) || answerKeyMap.get(qNum)?.source !== 'table') {
              answerKeyMap.set(qNum, {
                raw: rawAns,
                source: 'answer_key',
                confidence: 'high',
              });
            }
          }
        } else {
          // Check if line is a single letter (Format 5: Sequential Answer Key e.g. "B", "A", "D")
          const singleLetterMatch = line.match(/^[\(\[\{]?([a-dA-D])[\)\]\}]?$/);
          if (singleLetterMatch) {
            sequentialLetters.push(singleLetterMatch[1].toUpperCase());
          }
        }
      }
    }

    // Format 5: If sequential letters found and map is empty
    if (answerKeyMap.size === 0 && sequentialLetters.length > 0) {
      sequentialLetters.forEach((letter, idx) => {
        answerKeyMap.set(idx + 1, {
          raw: letter,
          source: 'sequential_answer_key',
          confidence: 'medium',
        });
      });
    }
  }

  return { answerKeyMap, answerKeySectionStartIndex };
}
