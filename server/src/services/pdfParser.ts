import type { DocumentBlock, ParsedQuestion, ParseResult } from './docxParser.js';
import { normalizeAnswer, QuestionOption } from './quizEvaluator.js';

export interface SimplePdfQuestion {
  id: number;
  question: string;
  options: string[];
  answer: string | null;
}

export interface FailedPdfBlock {
  questionNumber: number;
  rawText: string;
  reason: string;
}

export interface PdfParseDetailedResult extends ParseResult {
  simpleQuestions: SimplePdfQuestion[];
  failedBlocks: FailedPdfBlock[];
}

interface PositionedTextItem {
  str: string;
  x: number;
  y: number;
  width: number;
}

interface YLineGroup {
  y: number;
  items: PositionedTextItem[];
}

const Y_LINE_TOLERANCE = 2.0;
const SPACE_GAP_THRESHOLD = 1.5;

const PAGE_FOOTER_REGEX = /^(?:.*\b)?Page\s+\d+(?:\s+of\s+\d+)?$/i;
const STRICT_PAGE_FOOTER_REGEX = /^Page\s+\d+$/i;
const QUESTION_ID_META_REGEX = /^Question\s+ID\s*:\s*\d+$/i;

const FIRST_Q_PREFIX_REGEX = /^Q1\.\s+/m;
const FIRST_NUM_PREFIX_REGEX = /^1\.\s+/m;

const Q_PREFIX_SPLIT_REGEX = /^Q(\d{1,4})\.\s+/gm;
const NUM_PREFIX_SPLIT_REGEX = /^(\d{1,4})\.\s+/gm;

const PAREN_OPTION_BLOCK_REGEX =
  /^(.*?)\s*\(A\)\s*(.*?)\s*\(B\)\s*(.*?)\s*\(C\)\s*(.*?)\s*\(D\)\s*(.*?)(?:\s*(?:Correct\s+)?Answer\s*:\s*\(([A-D])\).*)?$/s;

const LINE_OPTION_REGEX = /^(?:[\(\[]([A-Da-d])[\)\]][\.\:\-]?\s+|([A-Da-d])[\.\)\:\-]\s+)(.*)$/;
const LINE_ANSWER_REGEX = /^(?:Correct\s+Answer|Correct\s+Option|Answer|Ans|Key)\s*[:\-—]\s*(.*)$/i;
const ANSWER_KEY_HEADER_REGEX =
  /^\s*(?:[-–—=*#]+\s*)?(?:QUICK\s+)?(?:ANSWER\s+KEYS?|SOLUTIONS?|ANSWER\s+SHEET|CORRECT\s+ANSWERS?|CORRECT\s+OPTIONS?|MCQ\s+ANSWERS?)(?:\s*[-–—=*#]+)?\s*$/i;

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

/**
 * Reconstructs reading-order lines on a single PDF page by grouping text items
 * by y-position (top-to-bottom) and sorting items left-to-right within each line.
 */
function buildLinesFromTextItems(items: any[]): string[] {
  const lineGroups: YLineGroup[] = [];

  for (const item of items) {
    if (!item || typeof item.str !== 'string' || item.str.length === 0) continue;
    const transform = Array.isArray(item.transform) ? item.transform : null;
    if (!transform || transform.length < 6) continue;

    const x = Number(transform[4]) || 0;
    const y = Number(transform[5]) || 0;
    const width = Number(item.width) || 0;

    let group = lineGroups.find((g) => Math.abs(g.y - y) <= Y_LINE_TOLERANCE);
    if (!group) {
      group = { y, items: [] };
      lineGroups.push(group);
    }
    group.items.push({ str: item.str, x, y, width });
  }

  // PDF y-coordinates increase upwards, so sort descending for top-to-bottom reading order.
  lineGroups.sort((a, b) => b.y - a.y);

  const lines: string[] = [];
  for (const group of lineGroups) {
    group.items.sort((a, b) => a.x - b.x);

    let lineText = '';
    let prevEndX: number | null = null;

    for (const part of group.items) {
      if (
        prevEndX !== null &&
        part.x - prevEndX > SPACE_GAP_THRESHOLD &&
        lineText.length > 0 &&
        !/\s$/.test(lineText) &&
        !/^\s/.test(part.str)
      ) {
        lineText += ' ';
      }
      lineText += part.str;
      prevEndX = part.x + part.width;
    }

    const trimmed = lineText.trim();
    if (trimmed) {
      lines.push(trimmed);
    }
  }

  return lines;
}

/**
 * Identifies repeated running page headers/footers (lines appearing at the top or bottom
 * of 3 or more pages) so multi-page exports don't inject banner text into questions.
 */
function findRepeatedEdgeLines(pages: string[][]): Set<string> {
  if (pages.length < 3) return new Set();
  const edgeCounts = new Map<string, number>();

  for (const pageLines of pages) {
    const candidates = new Set<string>();
    for (const line of pageLines.slice(0, 2)) candidates.add(line);
    for (const line of pageLines.slice(-2)) candidates.add(line);

    for (const line of candidates) {
      if (!/^(?:Q?\d+\.|[\(\[]?[A-D][\)\.\]]|Answer\s*:)/i.test(line)) {
        edgeCounts.set(line, (edgeCounts.get(line) || 0) + 1);
      }
    }
  }

  const repeated = new Set<string>();
  const minOccurrences = Math.min(3, pages.length);
  for (const [line, count] of edgeCounts.entries()) {
    if (count >= minOccurrences) {
      repeated.add(line);
    }
  }
  return repeated;
}

/**
 * Extracts normalized text lines page by page using pdf.js, removing page footers,
 * repeated running headers, and any title/metadata content before the first question.
 */
export async function extractCleanedPdfText(buffer: Buffer): Promise<string> {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const loadingTask = getDocument({
    data: new Uint8Array(buffer),
    verbosity: 0,
    useWorkerFetch: false,
  });
  const pdf = await loadingTask.promise;

  const pages: string[][] = [];
  try {
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      pages.push(buildLinesFromTextItems(textContent.items as any[]));
    }
  } finally {
    await loadingTask.destroy();
  }

  const repeatedEdgeLines = findRepeatedEdgeLines(pages);
  const allLines: string[] = [];

  for (const pageLines of pages) {
    for (let idx = 0; idx < pageLines.length; idx++) {
      const line = pageLines[idx];
      const isEdgeLine = idx < 2 || idx >= pageLines.length - 2;
      if (STRICT_PAGE_FOOTER_REGEX.test(line)) continue;
      if (isEdgeLine && PAGE_FOOTER_REGEX.test(line)) continue;
      if (isEdgeLine && repeatedEdgeLines.has(line)) continue;
      allLines.push(line);
    }
  }

  const joined = allLines.join('\n');
  const q1Idx = joined.search(FIRST_Q_PREFIX_REGEX);
  if (q1Idx >= 0) {
    return joined.slice(q1Idx);
  }
  const num1Idx = joined.search(FIRST_NUM_PREFIX_REGEX);
  if (num1Idx >= 0) {
    return joined.slice(num1Idx);
  }
  return joined;
}

/**
 * Splits off a trailing separate Answer Key section (Style 2) if present and parses
 * its question-number -> answer-letter mappings.
 */
function splitSeparateAnswerKey(text: string): { bodyText: string; answerKeyMap: Map<number, string> } {
  const lines = text.split(/\r?\n/);
  const answerKeyMap = new Map<number, string>();
  let splitIdx = -1;

  for (let i = 0; i < lines.length; i++) {
    if (ANSWER_KEY_HEADER_REGEX.test(lines[i])) {
      splitIdx = i;
      break;
    }
  }

  if (splitIdx === -1) {
    return { bodyText: text, answerKeyMap };
  }

  const keyLines = lines.slice(splitIdx + 1);
  const keyItemRegex = /(?:^|\s)(?:Q(?:uestion)?\s*)?(\d{1,4})\s*[\.\:\-—]\s*[\(\[\{]?([A-D])[\)\]\}]?(?=\s|$|[,\;])/gi;
  for (const line of keyLines) {
    for (const m of line.matchAll(keyItemRegex)) {
      const qNum = parseInt(m[1], 10);
      const letter = m[2].toUpperCase();
      if (!isNaN(qNum) && !answerKeyMap.has(qNum)) {
        answerKeyMap.set(qNum, letter);
      }
    }
  }

  return {
    bodyText: lines.slice(0, splitIdx).join('\n'),
    answerKeyMap,
  };
}

/**
 * Splits cleaned text into `{ questionNumber, rawBlock }` slices using either `Q<n>.`
 * or sequential `<n>.` line-start boundaries, never splitting on bare numbers.
 */
function splitQuestionBlocks(bodyText: string): Array<{ questionNumber: number; rawBlock: string }> {
  const usesQPrefix = FIRST_Q_PREFIX_REGEX.test(bodyText);
  const regex = usesQPrefix ? Q_PREFIX_SPLIT_REGEX : NUM_PREFIX_SPLIT_REGEX;
  const rawMatches = Array.from(bodyText.matchAll(regex));

  const acceptedMatches: Array<{ questionNumber: number; start: number; contentStart: number }> = [];
  let prevNum = 0;

  for (const m of rawMatches) {
    const qNum = parseInt(m[1], 10);
    const index = m.index ?? 0;
    const contentStart = index + m[0].length;

    if (usesQPrefix) {
      acceptedMatches.push({ questionNumber: qNum, start: index, contentStart });
      prevNum = qNum;
      continue;
    }

    // For plain `<num>. ` numbering, guard against stray wrapped numbers like "2026. "
    if (acceptedMatches.length === 0) {
      if (qNum === 1) {
        acceptedMatches.push({ questionNumber: qNum, start: index, contentStart });
        prevNum = qNum;
      }
    } else if (qNum > prevNum && qNum <= prevNum + 5) {
      acceptedMatches.push({ questionNumber: qNum, start: index, contentStart });
      prevNum = qNum;
    }
  }

  const blocks: Array<{ questionNumber: number; rawBlock: string }> = [];
  for (let i = 0; i < acceptedMatches.length; i++) {
    const current = acceptedMatches[i];
    const end = i + 1 < acceptedMatches.length ? acceptedMatches[i + 1].start : bodyText.length;
    blocks.push({
      questionNumber: current.questionNumber,
      rawBlock: bodyText.slice(current.contentStart, end).trim(),
    });
  }
  return blocks;
}

/**
 * Parses a single question block using either the strict `(A)-(D)` dotall pattern or
 * line-by-line `A.` / `A)` / `(A)` + `Answer:` extraction.
 */
function parseQuestionBlock(rawBlock: string): {
  questionText: string;
  options: QuestionOption[];
  answerLetter: string;
  rawAnswer: string;
} | null {
  const cleanedLines = rawBlock
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !QUESTION_ID_META_REGEX.test(l));
  const normalizedBlock = cleanedLines.join('\n');

  // Fast path for `(A) ... (B) ... (C) ... (D) ... Answer: (B) ...`
  const strictMatch = normalizedBlock.match(PAREN_OPTION_BLOCK_REGEX);
  if (strictMatch) {
    const questionText = normalizeWhitespace(strictMatch[1]);
    const optionTexts = [
      normalizeWhitespace(strictMatch[2]),
      normalizeWhitespace(strictMatch[3]),
      normalizeWhitespace(strictMatch[4]),
      normalizeWhitespace(strictMatch[5]),
    ];
    const answerLetter = strictMatch[6] ? strictMatch[6].toUpperCase() : '';
    const letters = ['A', 'B', 'C', 'D'] as const;
    return {
      questionText,
      options: optionTexts.map((text, idx) => ({ id: letters[idx], text })),
      answerLetter,
      rawAnswer: answerLetter ? `(${answerLetter}) ${optionTexts[answerLetter.charCodeAt(0) - 65] || ''}`.trim() : '',
    };
  }

  // Line-by-line parser for `A. ...`, `A) ...`, `[A] ...`, and `Answer: B` / `Answer: B - ...`
  const questionParts: string[] = [];
  const options: QuestionOption[] = [];
  const answerParts: string[] = [];
  let inAnswer = false;
  let expectedNextCode = 65; // 'A'

  for (const line of cleanedLines) {
    const ansMatch = line.match(LINE_ANSWER_REGEX);
    if (ansMatch) {
      inAnswer = true;
      if (ansMatch[1].trim()) {
        answerParts.push(ansMatch[1].trim());
      }
      continue;
    }

    if (inAnswer) {
      answerParts.push(line);
      continue;
    }

    const optMatch = line.match(LINE_OPTION_REGEX);
    if (optMatch) {
      const optLetter = (optMatch[1] || optMatch[2]).toUpperCase();
      if (optLetter.charCodeAt(0) === expectedNextCode) {
        options.push({ id: optLetter, text: (optMatch[3] || '').trim() });
        expectedNextCode++;
        continue;
      }
    }

    if (options.length > 0) {
      const lastOpt = options[options.length - 1];
      lastOpt.text = `${lastOpt.text} ${line}`.trim();
    } else {
      questionParts.push(line);
    }
  }

  if (options.length < 2) {
    return null;
  }

  const questionText = normalizeWhitespace(questionParts.join(' '));
  const cleanedOptions = options.map((opt) => ({
    id: opt.id,
    text: normalizeWhitespace(opt.text),
  }));
  const rawAnswer = normalizeWhitespace(answerParts.join(' '));

  let answerLetter = '';
  if (rawAnswer) {
    const letterMatch = rawAnswer.match(/^[\(\[\{]?([A-D])[\)\]\}]?(?:\s|$|[\.\:\-—])/i);
    if (letterMatch) {
      answerLetter = letterMatch[1].toUpperCase();
    } else {
      const normalized = normalizeAnswer(rawAnswer, cleanedOptions);
      if (normalized.length > 0) {
        answerLetter = normalized[0];
      }
    }
  }

  return {
    questionText,
    options: cleanedOptions,
    answerLetter,
    rawAnswer,
  };
}

/**
 * Parses a cleaned PDF text stream into structured MCQ questions supporting both `Q1.`/`(A)-(D)`
 * and `1.`/`A.`/`A)` formats with inline or separate answer keys.
 */
export function parseQuestionsFromCleanedPdfText(cleanedText: string): PdfParseDetailedResult {
  const { bodyText, answerKeyMap } = splitSeparateAnswerKey(cleanedText);
  const blocks = splitQuestionBlocks(bodyText);

  const questions: ParsedQuestion[] = [];
  const simpleQuestions: SimplePdfQuestion[] = [];
  const failedBlocks: FailedPdfBlock[] = [];
  const intermediateBlocks: DocumentBlock[] = [];

  let validOptionsCount = 0;
  let matchingAnswersCount = 0;
  let needsReviewCount = 0;
  let totalAnswerKeysFound = 0;

  for (const { questionNumber: qNum, rawBlock } of blocks) {
    intermediateBlocks.push({
      type: 'paragraph',
      text: `${qNum}. ${rawBlock}`,
      isHeading: false,
    });

    const parsed = parseQuestionBlock(rawBlock);
    if (!parsed || !parsed.questionText || parsed.options.some((opt) => opt.text.length === 0)) {
      const reason = 'Block did not match recognizable MCQ question and option structure.';
      console.warn(`[PDF Parser] Failed to parse Q${qNum}: ${reason}\nRaw text: ${rawBlock}`);
      failedBlocks.push({ questionNumber: qNum, rawText: rawBlock, reason });
      continue;
    }

    validOptionsCount++;

    let answerLetter = parsed.answerLetter;
    let rawAnswer = parsed.rawAnswer;
    let answerSource: ParsedQuestion['answerSource'] = 'inline';

    if (!answerLetter && answerKeyMap.has(qNum)) {
      answerLetter = answerKeyMap.get(qNum)!;
      rawAnswer = answerLetter;
      answerSource = 'answer_key';
    }

    let correctAnswer: string[] = [];
    let answerMatched = false;

    if (answerLetter) {
      totalAnswerKeysFound++;
      const answerIndex = answerLetter.charCodeAt(0) - 65;
      if (
        answerIndex >= 0 &&
        answerIndex < parsed.options.length &&
        parsed.options[answerIndex].text.length > 0
      ) {
        correctAnswer = [answerLetter];
        answerMatched = true;
        matchingAnswersCount++;
      } else {
        console.warn(
          `[PDF Parser] Q${qNum} answer letter "${answerLetter}" does not match an available option.\nRaw text: ${rawBlock}`
        );
      }
    }

    if (!answerMatched) {
      needsReviewCount++;
    }

    simpleQuestions.push({
      id: qNum,
      question: parsed.questionText,
      options: parsed.options.map((o) => o.text),
      answer: answerMatched ? answerLetter : null,
    });

    questions.push({
      questionNumber: qNum,
      question: parsed.questionText,
      type: 'single_choice',
      options: parsed.options,
      correctAnswer,
      rawCorrectAnswer: rawAnswer,
      topic: '',
      difficulty: '',
      explanation: '',
      confidence: answerMatched ? 'high' : 'needs_review',
      answerSource,
      answerConfidence: answerMatched ? 'high' : 'low',
      answerStatus: answerMatched ? 'verified' : 'needs_review',
    });
  }

  console.log('\n================== PDF PARSER SUMMARY ==================');
  console.log(`Question blocks detected: ${blocks.length}`);
  console.log(`Questions parsed: ${questions.length}`);
  console.log(`Questions with valid answer: ${matchingAnswersCount}`);
  console.log(`Blocks failed: ${failedBlocks.length}`);
  console.log('========================================================\n');

  return {
    questions,
    simpleQuestions,
    failedBlocks,
    rawText: cleanedText,
    totalFound: questions.length,
    totalAnswerKeysFound,
    validOptionsCount,
    matchingAnswersCount,
    needsReviewCount,
    confidenceWarning: needsReviewCount > 0 || failedBlocks.length > 0 || questions.length === 0,
    topicsFound: [],
    intermediateBlocks,
  };
}

/**
 * Parses a PDF file buffer into QuizForge's standard ParseResult (plus simpleQuestions & failedBlocks).
 */
export async function parsePdfBuffer(buffer: Buffer): Promise<PdfParseDetailedResult> {
  const cleanedText = await extractCleanedPdfText(buffer);
  return parseQuestionsFromCleanedPdfText(cleanedText);
}
