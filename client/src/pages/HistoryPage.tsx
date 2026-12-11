import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api, QuizItem } from '../services/api';
import { 
  History, 
  RotateCcw, 
  Eye, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Calendar,
  AlertCircle,
  Sparkles,
  ArrowRight
} from 'lucide-react';

export const HistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      setLoading(true);
      const res = await api.getQuizzes();
      setQuizzes(res.quizzes || []);
    } catch (err) {
      console.error('Failed to load quiz history:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRetake = async (quizId: string) => {
    try {
      setActionLoading(`retake-${quizId}`);
      const res = await api.retakeQuiz(quizId);
      navigate(`/quiz/${res.quizId}`);
    } catch (err: any) {
      alert(err.message || 'Failed to retake quiz.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRetryIncorrect = async (quizId: string) => {
    try {
      setActionLoading(`retry-${quizId}`);
      const res = await api.retryIncorrect(quizId);
      navigate(`/quiz/${res.quizId}`);
    } catch (err: any) {
      alert(err.message || 'No incorrect questions to retry!');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (quizId: string) => {
    if (!window.confirm('Are you sure you want to delete this quiz record?')) return;
    try {
      await api.deleteQuiz(quizId);
      setQuizzes((prev) => prev.filter((q) => q.id !== quizId));
    } catch (err: any) {
      alert(err.message || 'Failed to delete quiz.');
    }
  };

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}m ${secs}s`;
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-[#E8DED8]/40 rounded-xl w-64 mx-auto" />
          <div className="h-44 bg-white border border-[#E8DED8] rounded-2xl mt-6" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-2 border-b border-[#E8DED8]">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#FDF1EB] text-[#9E4525] text-xs font-bold uppercase tracking-wider mb-2">
            <History className="w-3.5 h-3.5 text-[#C65D32]" />
            <span>Assessment Log</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#25211F]">
            Quiz History & Attempts
          </h1>
          <p className="text-xs sm:text-sm text-[#756C67] mt-1">
            Review past scores, retake previous quizzes, or practice questions you missed.
          </p>
        </div>

        <Link
          to="/upload"
          className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-[#C65D32] hover:bg-[#9E4525] text-white text-xs font-bold shadow-md shadow-[#C65D32]/25 transition-all"
        >
          <span>Create New Quiz</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {quizzes.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-[#E8DED8] shadow-soft-sm space-y-4">
          <History className="w-12 h-12 text-[#C65D32] mx-auto opacity-50" />
          <h3 className="text-base font-bold text-[#25211F]">No quiz attempts found</h3>
          <p className="text-xs text-[#756C67] max-w-sm mx-auto">
            Upload your PDF or DOCX document and take a quiz to record your first score.
          </p>
          <Link
            to="/upload"
            className="inline-flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-[#C65D32] text-white text-xs font-bold"
          >
            <span>Upload PDF / DOCX</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {quizzes.map((quiz) => {
            const isCompleted = quiz.status === 'completed';
            const dateStr = quiz.completed_at || quiz.created_at;
            const formattedDate = new Date(dateStr).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <div
                key={quiz.id}
                className="bg-white rounded-3xl p-6 sm:p-7 border border-[#E8DED8] shadow-soft-sm hover:border-[#C65D32]/40 transition-all flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6"
              >
                {/* Left: Info */}
                <div className="space-y-2 flex-1">
                  <div className="flex items-center space-x-2.5">
                    <h3 className="text-base font-bold text-[#25211F]">{quiz.title}</h3>
                    {quiz.quiz_type === 'weak_areas' && (
                      <span className="px-2.5 py-0.5 rounded-md bg-[#FEF8F5] text-[#C65D32] text-[10px] font-bold border border-[#E98A61]/30">
                        Weak Area Practice
                      </span>
                    )}
                    {quiz.quiz_type === 'retry_incorrect' && (
                      <span className="px-2.5 py-0.5 rounded-md bg-[#FDF1F1] text-[#C94C4C] text-[10px] font-bold border border-[#C94C4C]/20">
                        Missed Retry
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#756C67]">
                    <span className="flex items-center gap-1 font-medium">
                      <Calendar className="w-3.5 h-3.5" />
                      {formattedDate}
                    </span>
                    <span>•</span>
                    <span className="font-semibold text-[#25211F]">
                      {quiz.total_questions} Questions
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {formatTimer(quiz.time_spent_seconds)}
                    </span>
                    <span>•</span>
                    <span className={isCompleted ? 'text-[#3F7D58] font-bold' : 'text-[#C78A32] font-bold'}>
                      {isCompleted ? 'Completed' : 'In Progress'}
                    </span>
                  </div>
                </div>

                {/* Center: Score summary if completed */}
                {isCompleted ? (
                  <div className="flex items-center space-x-4 px-5 py-3 rounded-2xl bg-[#FFFDFB] border border-[#E8DED8]">
                    <div className="text-center">
                      <span className="text-[10px] uppercase font-bold text-[#756C67]">Score</span>
                      <div className="text-sm font-extrabold text-[#25211F]">
                        {quiz.score}/{quiz.total_questions}
                      </div>
                    </div>
                    <div className="w-[1px] h-8 bg-[#E8DED8]" />
                    <div className="text-center">
                      <span className="text-[10px] uppercase font-bold text-[#756C67]">Percentage</span>
                      <div className="text-sm font-extrabold text-[#C65D32]">
                        {quiz.percentage}%
                      </div>
                    </div>
                    <div className="w-[1px] h-8 bg-[#E8DED8]" />
                    <div className="flex items-center space-x-2 text-xs">
                      <span className="flex items-center text-[#3F7D58] font-semibold" title="Correct">
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                        {quiz.correct_count}
                      </span>
                      <span className="flex items-center text-[#C94C4C] font-semibold" title="Incorrect">
                        <XCircle className="w-3.5 h-3.5 mr-1" />
                        {quiz.wrong_count}
                      </span>
                    </div>
                  </div>
                ) : (
                  <Link
                    to={`/quiz/${quiz.id}`}
                    className="px-4 py-2 rounded-xl bg-[#C65D32] text-white text-xs font-bold"
                  >
                    Resume Quiz
                  </Link>
                )}

                {/* Right: Actions */}
                <div className="flex items-center space-x-2 w-full lg:w-auto justify-end">
                  {isCompleted && (
                    <>
                      <Link
                        to={`/quiz/${quiz.id}/results`}
                        className="p-2 rounded-xl border border-[#E8DED8] hover:border-[#C65D32] text-[#756C67] hover:text-[#C65D32] transition-colors"
                        title="View Results"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>

                      {quiz.wrong_count > 0 && (
                        <button
                          onClick={() => handleRetryIncorrect(quiz.id)}
                          disabled={actionLoading === `retry-${quiz.id}`}
                          className="px-3 py-1.5 rounded-xl bg-[#FEF8F5] border border-[#E98A61]/40 text-[#C65D32] hover:bg-[#FDF1EB] text-xs font-bold transition-colors disabled:opacity-50"
                          title="Practice incorrect questions"
                        >
                          Retry Missed
                        </button>
                      )}

                      <button
                        onClick={() => handleRetake(quiz.id)}
                        disabled={actionLoading === `retake-${quiz.id}`}
                        className="px-3 py-1.5 rounded-xl border border-[#E8DED8] hover:bg-[#F8F5F2] text-[#25211F] text-xs font-semibold transition-colors disabled:opacity-50"
                        title="Retake full quiz"
                      >
                        Retake
                      </button>
                    </>
                  )}

                  <button
                    onClick={() => handleDelete(quiz.id)}
                    className="p-2 rounded-xl text-[#756C67] hover:text-[#C94C4C] hover:bg-[#FDF1F1] transition-colors"
                    title="Delete record"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
