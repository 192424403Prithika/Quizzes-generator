const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const withDomain = rawApiUrl && !rawApiUrl.includes('.') && !rawApiUrl.includes('localhost') && !rawApiUrl.includes(':')
  ? `${rawApiUrl}.onrender.com`
  : rawApiUrl;
const normalizedOrigin = withDomain
  ? /^https?:\/\//i.test(withDomain)
    ? withDomain
    : `https://${withDomain}`
  : '';
const API_BASE = normalizedOrigin
  ? normalizedOrigin.endsWith('/api')
    ? normalizedOrigin
    : `${normalizedOrigin}/api`
  : '/api';

export interface User {
  id: string;
  name: string;
  email: string;
  created_at?: string;
}

export interface DocumentItem {
  id: string;
  filename: string;
  original_name?: string;
  questionCount: number;
  question_count?: number;
  topics: string[];
  confidenceWarning?: boolean;
}

export interface QuestionOption {
  id: string; // 'A', 'B', 'C', 'D'
  text: string;
}

export interface AnalysisSummary {
  totalFound: number;
  totalAnswerKeysFound: number;
  validOptionsCount: number;
  matchingAnswersCount: number;
  needsReviewCount: number;
}

export interface QuestionItem {
  id: string;
  document_id: string;
  question_number: number;
  question_text: string;
  options: QuestionOption[];
  correct_answer?: string[];
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | '';
  explanation?: string;
  confidence?: 'high' | 'medium' | 'needs_review';
  question_type?: 'single_choice' | 'multiple_choice' | 'true_false';
  answer_source?: 'inline' | 'answer_key' | 'table' | 'sequential_answer_key' | 'full_text_match' | 'manual';
  answer_confidence?: 'high' | 'medium' | 'low';
  answer_status?: 'verified' | 'needs_review';
  raw_correct_answer?: string;
}

export interface QuizItem {
  id: string;
  user_id: string;
  document_id?: string;
  title: string;
  quiz_type: string;
  total_questions: number;
  score: number;
  percentage: number;
  correct_count: number;
  wrong_count: number;
  unanswered_count: number;
  time_spent_seconds: number;
  status: 'in_progress' | 'completed';
  created_at: string;
  completed_at?: string;
  document_name?: string;
}

export interface QuizTakingQuestion {
  answer_id: string;
  user_answer?: string[] | string | null;
  is_marked_for_review: number;
  question_id: string;
  question_number: number;
  question_text: string;
  options: QuestionOption[];
  topic: string;
  difficulty: string;
  explanation?: string;
  question_type: 'single_choice' | 'multiple_choice' | 'true_false';
  type?: 'single_choice' | 'multiple_choice' | 'true_false';
  correct_answer?: string[];
  is_correct?: number;
}


function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('quizforge_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function request<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = {
    ...getAuthHeader(),
    ...(options.headers || {}),
  };

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (err: any) {
    throw new Error(
      `Unable to reach backend (${API_BASE}). If on Render Free Tier, wait ~30–60s for the backend to wake up and try again.`
    );
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `HTTP error ${res.status}`);
  }

  return data;
}

export const api = {
  // Auth
  register: (name: string, email: string, password: string) =>
    request<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    }),

  login: (email: string, password: string) =>
    request<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }),

  getMe: () => request<{ user: User }>('/auth/me'),

  // Documents
  uploadDocument: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<{ document: DocumentItem; questions: QuestionItem[] }>('/documents/upload', {
      method: 'POST',
      body: formData,
    });
  },
  uploadDocx: (file: File) => api.uploadDocument(file),

  getDocument: (id: string) =>
    request<{ document: any; questions: QuestionItem[]; analysisSummary?: AnalysisSummary }>(`/documents/${id}`),

  reparseDocument: (id: string) =>
    request<{ document: any; questions: QuestionItem[]; analysisSummary?: AnalysisSummary }>(`/documents/${id}/reparse`, {
      method: 'POST',
    }),

  getDocumentDebug: (id: string) =>
    request<{ document: any; questions: QuestionItem[]; intermediateBlocks?: any[]; parserSummary?: AnalysisSummary }>(`/documents/${id}/debug`),

  updateQuestion: (docId: string, qId: string, data: Partial<QuestionItem>) =>
    request<{ question: QuestionItem }>(`/documents/${docId}/questions/${qId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),

  deleteDocument: (id: string) =>
    request<{ success: boolean }>(`/documents/${id}`, { method: 'DELETE' }),

  // Quizzes
  createQuiz: (documentId: string, title?: string, selectedQuestionIds?: string[]) =>
    request<{ quizId: string; title: string; totalQuestions: number }>('/quizzes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ documentId, title, selectedQuestionIds }),
    }),

  getQuizzes: () => request<{ quizzes: QuizItem[] }>('/quizzes'),

  getQuiz: (id: string) =>
    request<{ quiz: QuizItem; questions: QuizTakingQuestion[] }>(`/quizzes/${id}`),

  saveQuizProgress: (id: string, answers: Record<string, { user_answer: string; marked: boolean }>, timeSpentSeconds: number) =>
    request<{ success: boolean }>(`/quizzes/${id}/save-progress`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers, timeSpentSeconds }),
    }),

  submitQuiz: (id: string, answers: Record<string, string>, timeSpentSeconds: number) =>
    request<{
      success: boolean;
      quizId: string;
      score: number;
      totalQuestions: number;
      percentage: number;
      correctCount: number;
      wrongCount: number;
      unansweredCount: number;
      topicBreakdown: Record<string, { total: number; correct: number; accuracy: number }>;
    }>(`/quizzes/${id}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers, timeSpentSeconds }),
    }),

  getQuizResults: (id: string) =>
    request<{ quiz: QuizItem; questions: QuizTakingQuestion[]; topics: any[] }>(`/quizzes/${id}/results`),

  retakeQuiz: (id: string) =>
    request<{ quizId: string; title: string; totalQuestions: number }>(`/quizzes/${id}/retake`, {
      method: 'POST',
    }),

  retryIncorrect: (id: string) =>
    request<{ quizId: string; title: string; totalQuestions: number }>(`/quizzes/${id}/retry-incorrect`, {
      method: 'POST',
    }),

  practiceWeakAreas: () =>
    request<{ quizId: string; title: string; totalQuestions: number; weakTopicsTargeted: string[] }>('/quizzes/practice-weak', {
      method: 'POST',
    }),

  deleteQuiz: (id: string) =>
    request<{ success: boolean }>(`/quizzes/${id}`, { method: 'DELETE' }),

  // Analytics
  getOverallAnalytics: () => request<{ analytics: any }>('/analytics/overall'),
  getWeakAreas: () => request<{ weakestTopic: any; needsAttention: any[]; allTopics: any[]; laggingInsights: any[] }>('/analytics/weak-areas'),
};
