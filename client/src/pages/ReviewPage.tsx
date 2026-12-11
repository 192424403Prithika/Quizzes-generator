import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api, QuizItem, QuizTakingQuestion } from '../services/api';
import { 
  ArrowLeft, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Flag, 
  Filter, 
  RotateCcw,
  Sparkles,
  Info
} from 'lucide-react';

export const ReviewPage: React.FC = () => {
  const { quizId } = useParams<{ quizId: string }>();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState<QuizItem | null>(null);
  const [questions, setQuestions] = useState<QuizTakingQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<'all' | 'wrong' | 'correct' | 'marked'>('all');

  useEffect(() => {
    if (quizId) {
      loadReview(quizId);
    }
  }, [quizId]);

  const loadReview = async (id: string) => {
    try {
      setLoading(true);
      const res = await api.getQuizResults(id);
      setQuiz(res.quiz);
      setQuestions(res.questions);
    } catch (err) {
      console.error('Failed to load review:', err);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading || !quiz) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-[#E8DED8]/40 rounded-xl w-64 mx-auto" />
          <div className="h-64 bg-white rounded-3xl border border-[#E8DED8] mt-6" />
        </div>
      </div>
    );
  }

  const filteredQuestions = questions.filter((q) => {
    if (activeFilter === 'wrong') return !q.is_correct;
    if (activeFilter === 'correct') return !!q.is_correct;
    if (activeFilter === 'marked') return !!q.is_marked_for_review;
    return true;
  });

  const wrongCount = questions.filter((q) => !q.is_correct).length;
  const correctCount = questions.filter((q) => !!q.is_correct).length;
  const markedCount = questions.filter((q) => !!q.is_marked_for_review).length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <button
          onClick={() => navigate(`/quiz/${quiz.id}/results`)}
          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-[#756C67] hover:text-[#C65D32] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Results</span>
        </button>

        <div className="flex items-center space-x-3">
          <Link
            to="/dashboard"
            className="px-4 py-2 rounded-xl border border-[#E8DED8] bg-white text-xs font-bold text-[#25211F] hover:bg-[#F8F5F2]"
          >
            Dashboard
          </Link>
          <Link
            to="/performance"
            className="px-4 py-2 rounded-xl bg-[#C65D32] text-white text-xs font-bold shadow-sm hover:bg-[#9E4525]"
          >
            Performance Analytics
          </Link>
        </div>
      </div>

      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E8DED8] shadow-soft-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <span className="px-2.5 py-0.5 rounded-full bg-[#FDF1EB] text-[#9E4525] text-xs font-bold border border-[#E98A61]/30">
            Authoritative Review
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#25211F] mt-1.5">
            Question-by-Question Review
          </h1>
          <p className="text-xs sm:text-sm text-[#756C67] mt-1">
            Compare your submissions directly with the document answer key and explanations.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="p-3 rounded-2xl bg-[#EDF6F0] border border-[#3F7D58]/20 text-center min-w-[80px]">
            <span className="text-[10px] font-bold text-[#3F7D58] uppercase">Correct</span>
            <div className="text-xl font-extrabold text-[#3F7D58]">{quiz.correct_count}</div>
          </div>
          <div className="p-3 rounded-2xl bg-[#FDF1F1] border border-[#C94C4C]/20 text-center min-w-[80px]">
            <span className="text-[10px] font-bold text-[#C94C4C] uppercase">Incorrect</span>
            <div className="text-xl font-extrabold text-[#C94C4C]">{quiz.wrong_count}</div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setActiveFilter('all')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeFilter === 'all'
              ? 'bg-[#25211F] text-white'
              : 'bg-white border border-[#E8DED8] text-[#756C67] hover:border-[#25211F]'
          }`}
        >
          All Questions ({questions.length})
        </button>

        <button
          onClick={() => setActiveFilter('wrong')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeFilter === 'wrong'
              ? 'bg-[#C94C4C] text-white'
              : 'bg-white border border-[#E8DED8] text-[#C94C4C] hover:border-[#C94C4C]'
          }`}
        >
          Incorrect Only ({wrongCount})
        </button>

        <button
          onClick={() => setActiveFilter('correct')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeFilter === 'correct'
              ? 'bg-[#3F7D58] text-white'
              : 'bg-white border border-[#E8DED8] text-[#3F7D58] hover:border-[#3F7D58]'
          }`}
        >
          Correct Only ({correctCount})
        </button>

        {markedCount > 0 && (
          <button
            onClick={() => setActiveFilter('marked')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              activeFilter === 'marked'
                ? 'bg-[#C78A32] text-white'
                : 'bg-white border border-[#E8DED8] text-[#C78A32] hover:border-[#C78A32]'
            }`}
          >
            Marked for Review ({markedCount})
          </button>
        )}
      </div>

      {/* Question Cards List */}
      <div className="space-y-4">
        {filteredQuestions.map((q) => {
          const isCorrect = !!q.is_correct;

          // Normalize user and correct answer lists to string arrays of option IDs
          const userAnsList: string[] = Array.isArray(q.user_answer)
            ? q.user_answer
            : q.user_answer
            ? [String(q.user_answer).toUpperCase()]
            : [];

          const correctAnsList: string[] = Array.isArray(q.correct_answer)
            ? q.correct_answer
            : q.correct_answer
            ? [String(q.correct_answer).toUpperCase()]
            : [];

          return (
            <div
              key={q.question_id}
              className={`bg-white rounded-3xl p-7 border transition-all shadow-soft-sm ${
                isCorrect ? 'border-[#3F7D58]/30' : 'border-[#C94C4C]/35 bg-[#FFFCFC]'
              }`}
            >
              {/* Question Header */}
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex items-center space-x-2">
                  <span
                    className={`w-8 h-8 rounded-xl font-bold text-xs flex items-center justify-center ${
                      isCorrect ? 'bg-[#EDF6F0] text-[#3F7D58]' : 'bg-[#FDF1F1] text-[#C94C4C]'
                    }`}
                  >
                    {q.question_number}
                  </span>
                  {q.topic && (
                    <span className="px-2.5 py-0.5 rounded-md bg-[#F8F5F2] text-xs font-bold text-[#25211F]">
                      {q.topic}
                    </span>
                  )}
                  {q.difficulty && (
                    <span className="text-xs text-[#756C67]">
                      {q.topic ? `• ${q.difficulty}` : q.difficulty}
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  {q.is_marked_for_review === 1 && (
                    <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-md bg-[#FEF7EC] text-[#C78A32] text-[10px] font-bold border border-[#C78A32]/30">
                      <Flag className="w-3 h-3 fill-[#C78A32]" />
                      <span>Marked</span>
                    </span>
                  )}
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold flex items-center space-x-1.5 ${
                      isCorrect
                        ? 'bg-[#EDF6F0] text-[#3F7D58] border border-[#3F7D58]/20'
                        : 'bg-[#FDF1F1] text-[#C94C4C] border border-[#C94C4C]/20'
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Correct</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Incorrect</span>
                      </>
                    )}
                  </span>
                </div>
              </div>

              {/* Statement */}
              <h3 className="text-base sm:text-lg font-bold text-[#25211F] mb-4">
                {q.question_text}
              </h3>

              {/* Canonical Options Evaluation Grid */}
              <div className="space-y-2.5 mb-4">
                {q.options.map((opt) => {
                  const isThisUserAns = userAnsList.includes(opt.id);
                  const isThisCorrect = correctAnsList.includes(opt.id);

                  let optClass = 'border-[#E8DED8] bg-[#FFFDFB] text-[#756C67]';

                  if (isThisCorrect && isThisUserAns) {
                    optClass = 'border-2 border-[#3F7D58] bg-[#EDF6F0] text-[#3F7D58] font-bold shadow-soft-sm';
                  } else if (isThisCorrect && !isThisUserAns) {
                    optClass = 'border-2 border-[#3F7D58] bg-[#EDF6F0] text-[#3F7D58] font-bold shadow-soft-sm';
                  } else if (isThisUserAns && !isThisCorrect) {
                    optClass = 'border-2 border-[#C94C4C] bg-[#FDF1F1] text-[#C94C4C] font-semibold shadow-soft-sm';
                  }

                  return (
                    <div
                      key={opt.id}
                      className={`p-3.5 rounded-2xl border text-xs flex items-center justify-between transition-colors ${optClass}`}
                    >
                      <div className="flex items-center space-x-3">
                        <span className="w-7 h-7 rounded-xl bg-white border border-current font-extrabold flex items-center justify-center text-xs shadow-sm">
                          {opt.id}
                        </span>
                        <span className="text-sm font-semibold">{opt.text}</span>
                      </div>

                      <div className="flex items-center space-x-2">
                        {isThisUserAns && isThisCorrect && (
                          <span className="text-[10px] px-2.5 py-1 rounded-lg bg-[#3F7D58] text-white font-bold flex items-center gap-1 shadow-sm">
                            <span>Your Answer ✓</span>
                          </span>
                        )}
                        {isThisUserAns && !isThisCorrect && (
                          <span className="text-[10px] px-2.5 py-1 rounded-lg bg-[#C94C4C] text-white font-bold flex items-center gap-1 shadow-sm">
                            <span>Your Answer ✗</span>
                          </span>
                        )}
                        {!isThisUserAns && isThisCorrect && (
                          <span className="text-[10px] px-2.5 py-1 rounded-lg bg-[#3F7D58] text-white font-bold flex items-center gap-1 shadow-sm">
                            <span>Correct Answer ✓</span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Why / Explanation Box */}
              {q.explanation && (
                <div className="p-4 rounded-2xl bg-[#FEF8F5] border border-[#E98A61]/30 text-xs text-[#25211F] space-y-1">
                  <div className="flex items-center space-x-1.5 font-bold text-[#9E4525]">
                    <Info className="w-3.5 h-3.5 text-[#C65D32]" />
                    <span>Why:</span>
                  </div>
                  <p className="leading-relaxed text-[#756C67] pl-5">
                    {q.explanation}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
