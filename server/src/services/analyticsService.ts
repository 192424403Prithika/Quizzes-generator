import { queryAll } from '../db/database.js';

export interface TopicInsight {
  topic: string;
  totalQuestions: number;
  correctAnswers: number;
  accuracy: number;
  status: 'strong' | 'moderate' | 'weak';
}

export interface DifficultyInsight {
  difficulty: string;
  total: number;
  correct: number;
  accuracy: number;
}

export interface QuestionTypeInsight {
  type: string;
  total: number;
  correct: number;
  accuracy: number;
}

export interface ScoreTrendPoint {
  quizId: string;
  title: string;
  score: number;
  percentage: number;
  date: string;
}

export interface OverallAnalytics {
  totalQuizzesCompleted: number;
  totalQuestionsAttempted: number;
  averageScorePercentage: number;
  bestScorePercentage: number;
  lowestScorePercentage: number;
  strongestTopic: TopicInsight | null;
  weakestTopic: TopicInsight | null;
  topics: TopicInsight[];
  needsAttentionTopics: TopicInsight[];
  scoreTrend: ScoreTrendPoint[];
  difficultyBreakdown: DifficultyInsight[];
  questionTypeBreakdown: QuestionTypeInsight[];
  laggingInsights: {
    topic: string;
    incorrectCount: number;
    totalCount: number;
    accuracy: number;
    focusAreas: string[];
  }[];
  strengthInsights: {
    topic: string;
    accuracy: number;
    concepts: string[];
  }[];
}

export function getUserAnalytics(userId: string): OverallAnalytics {
  // Fetch all completed quizzes for this user
  const quizzes = queryAll(`
    SELECT id, title, total_questions, score, percentage, completed_at
    FROM quizzes
    WHERE user_id = ? AND status = 'completed'
    ORDER BY completed_at ASC
  `, userId) as any[];

  // Fetch topic performances aggregate
  const topicRows = queryAll(`
    SELECT topic,
           SUM(total_questions) as totalQuestions,
           SUM(correct_answers) as correctAnswers
    FROM performance
    WHERE user_id = ?
    GROUP BY topic
  `, userId) as any[];

  const topics: TopicInsight[] = topicRows.map(row => {
    const total = Number(row.totalQuestions) || 0;
    const correct = Number(row.correctAnswers) || 0;
    const accuracy = total > 0 ? Math.round((correct / total) * 1000) / 10 : 0;
    let status: 'strong' | 'moderate' | 'weak' = 'moderate';
    if (accuracy >= 75) status = 'strong';
    else if (accuracy < 60) status = 'weak';

    return {
      topic: row.topic,
      totalQuestions: total,
      correctAnswers: correct,
      accuracy,
      status,
    };
  }).sort((a, b) => a.accuracy - b.accuracy);

  const needsAttentionTopics = topics.filter(t => t.accuracy < 60);
  const strongestTopic = topics.length > 0 ? [...topics].sort((a, b) => b.accuracy - a.accuracy)[0] : null;
  const weakestTopic = topics.length > 0 ? topics[0] : null;

  // Overall totals
  let totalQuestionsAttempted = 0;
  let totalScoreSum = 0;
  let bestScorePercentage = 0;
  let lowestScorePercentage = quizzes.length > 0 ? 100 : 0;

  const scoreTrend: ScoreTrendPoint[] = quizzes.map((q, idx) => {
    totalQuestionsAttempted += Number(q.total_questions) || 0;
    const pct = Number(q.percentage) || 0;
    totalScoreSum += pct;
    if (pct > bestScorePercentage) bestScorePercentage = pct;
    if (pct < lowestScorePercentage) lowestScorePercentage = pct;

    const d = q.completed_at ? new Date(q.completed_at) : new Date();
    const dateFormatted = `${d.getMonth() + 1}/${d.getDate()}`;

    return {
      quizId: q.id,
      title: q.title || `Quiz ${idx + 1}`,
      score: Number(q.score) || 0,
      percentage: pct,
      date: dateFormatted,
    };
  });

  const averageScorePercentage = quizzes.length > 0 
    ? Math.round((totalScoreSum / quizzes.length) * 10) / 10 
    : 0;

  // Question difficulty and type breakdown from all completed quiz answers
  const answerStats = queryAll(`
    SELECT q.difficulty, q.question_type, qa.is_correct
    FROM quiz_answers qa
    JOIN questions q ON qa.question_id = q.id
    JOIN quizzes qz ON qa.quiz_id = qz.id
    WHERE qz.user_id = ? AND qz.status = 'completed'
  `, userId) as any[];

  const diffMap: Record<string, { total: number; correct: number }> = {
    Easy: { total: 0, correct: 0 },
    Medium: { total: 0, correct: 0 },
    Hard: { total: 0, correct: 0 },
  };

  const typeMap: Record<string, { total: number; correct: number }> = {};

  for (const row of answerStats) {
    const diff = (row.difficulty || '').trim();
    if (diff) {
      if (!diffMap[diff]) diffMap[diff] = { total: 0, correct: 0 };
      diffMap[diff].total++;
      if (row.is_correct) diffMap[diff].correct++;
    }

    const qType = row.question_type || 'Multiple Choice';
    if (!typeMap[qType]) typeMap[qType] = { total: 0, correct: 0 };
    typeMap[qType].total++;
    if (row.is_correct) typeMap[qType].correct++;
  }

  const difficultyBreakdown: DifficultyInsight[] = Object.entries(diffMap).map(([difficulty, data]) => ({
    difficulty,
    total: data.total,
    correct: data.correct,
    accuracy: data.total > 0 ? Math.round((data.correct / data.total) * 1000) / 10 : 0,
  }));

  const questionTypeBreakdown: QuestionTypeInsight[] = Object.entries(typeMap).map(([type, data]) => ({
    type,
    total: data.total,
    correct: data.correct,
    accuracy: data.total > 0 ? Math.round((data.correct / data.total) * 1000) / 10 : 0,
  }));

  const laggingInsights = topics
    .filter(t => t.accuracy < 65)
    .slice(0, 3)
    .map(t => {
      const incorrect = t.totalQuestions - t.correctAnswers;
      const subAreas = getSubTopicConcepts(t.topic);
      return {
        topic: t.topic,
        incorrectCount: incorrect,
        totalCount: t.totalQuestions,
        accuracy: t.accuracy,
        focusAreas: subAreas,
      };
    });

  const strengthInsights = topics
    .filter(t => t.accuracy >= 75)
    .slice(0, 3)
    .map(t => {
      const subAreas = getSubTopicConcepts(t.topic);
      return {
        topic: t.topic,
        accuracy: t.accuracy,
        concepts: subAreas,
      };
    });

  return {
    totalQuizzesCompleted: quizzes.length,
    totalQuestionsAttempted,
    averageScorePercentage,
    bestScorePercentage,
    lowestScorePercentage: quizzes.length > 0 ? lowestScorePercentage : 0,
    strongestTopic,
    weakestTopic,
    topics,
    needsAttentionTopics,
    scoreTrend,
    difficultyBreakdown,
    questionTypeBreakdown,
    laggingInsights,
    strengthInsights,
  };
}

function getSubTopicConcepts(topic: string): string[] {
  const map: Record<string, string[]> = {
    'Operating Systems': ['CPU & Process Scheduling', 'Deadlock Detection & Prevention', 'Virtual Memory & Paging'],
    'Data Structures': ['Balanced Trees (AVL/Red-Black)', 'Heap Operations', 'Graph Representations'],
    'Algorithms': ['Dynamic Programming Subproblems', 'Graph Traversal (DFS/BFS)', 'Asymptotic Complexity Analysis'],
    'Database Concepts': ['ACID Transaction Guarantees', 'B-Tree Indexing Mechanics', '3NF / BCNF Normalization'],
    'Computer Networks': ['TCP Handshake & Congestion Control', 'Subnet Mask Calculations', 'DNS & HTTP/2 Protocols'],
    'Software Engineering': ['SOLID Principles', 'Creational & Structural Patterns', 'Test-Driven Refactoring'],
  };
  return map[topic] || ['Core Terminology', 'Fundamental Implementation Rules', 'Practical Problem Scenarios'];
}
