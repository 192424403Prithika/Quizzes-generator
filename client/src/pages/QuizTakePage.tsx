import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, QuizItem, QuizTakingQuestion } from '../services/api';
import { QuestionPalette } from '../components/QuestionPalette';
import { 
  ArrowLeft, 
  ArrowRight, 
  Flag, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  Sparkles,
  HelpCircle,
  Check
} from 'lucide-react';

export const QuizTakePage: React.FC = () => {
  const { quizId } = useParams<{ quizId: string }>();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState<QuizItem | null>(null);
  const [questions, setQuestions] = useState<QuizTakingQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, { user_answer: any; marked: boolean }>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [secondsElapsed, setSecondsElapsed] = useState(0);

  const saveTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (quizId) {
      loadQuiz(quizId);
    }
  }, [quizId]);

  // Timer interval
  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const loadQuiz = async (id: string) => {
    try {
      setLoading(true);
      const res = await api.getQuiz(id);
      setQuiz(res.quiz);
      setQuestions(res.questions);

      if (res.quiz.status === 'completed') {
        navigate(`/quiz/${id}/results`, { replace: true });
        return;
      }

      // Initialize state with existing saved answers
      const initialAnswers: Record<string, { user_answer: any; marked: boolean }> = {};
      res.questions.forEach((q) => {
        let userAns = q.user_answer;
        if (Array.isArray(userAns) && userAns.length === 1 && q.question_type !== 'multiple_choice') {
          userAns = userAns[0];
        }
        initialAnswers[q.question_id] = {
          user_answer: userAns || '',
          marked: !!q.is_marked_for_review,
        };
      });
      setAnswers(initialAnswers);
      setSecondsElapsed(res.quiz.time_spent_seconds || 0);
    } catch (err) {
      console.error('Failed to load quiz:', err);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (questionId: string, optionId: string, qType: string = 'single_choice') => {
    const currentMarked = answers[questionId]?.marked || false;

    if (qType === 'multiple_choice') {
      // Multiple-choice checkbox behavior
      let currentSelected: string[] = [];
      const prev = answers[questionId]?.user_answer;
      if (Array.isArray(prev)) currentSelected = [...prev];
      else if (prev) currentSelected = [String(prev)];

      const next = currentSelected.includes(optionId)
        ? currentSelected.filter(id => id !== optionId)
        : [...currentSelected, optionId];

      const updated = {
        ...answers,
        [questionId]: {
          user_answer: next,
          marked: currentMarked,
        },
      };
      setAnswers(updated);
      debouncedSaveProgress(updated);
    } else {
      // Single-choice RADIO-BUTTON behavior: exactly ONE option ID is stored
      const updated = {
        ...answers,
        [questionId]: {
          user_answer: optionId, // "A", "B", etc.
          marked: currentMarked,
        },
      };
      setAnswers(updated);
      debouncedSaveProgress(updated);
    }
  };

  const handleToggleMarkReview = (questionId: string) => {
    const current = answers[questionId] || { user_answer: '', marked: false };
    const updated = {
      ...answers,
      [questionId]: {
        ...current,
        marked: !current.marked,
      },
    };
    setAnswers(updated);
    debouncedSaveProgress(updated);
  };

  const debouncedSaveProgress = (currentAnswers: Record<string, { user_answer: any; marked: boolean }>) => {
    if (!quizId) return;
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      api.saveQuizProgress(quizId, currentAnswers, secondsElapsed).catch(() => {});
    }, 1000);
  };

  const handleSubmitQuiz = async () => {
    if (!quizId) return;
    try {
      setSubmitting(true);
      const flatAnswers: Record<string, any> = {};
      Object.entries(answers).forEach(([qId, val]) => {
        if (val.user_answer !== undefined && val.user_answer !== null && val.user_answer !== '') {
          flatAnswers[qId] = val.user_answer;
        }
      });

      await api.submitQuiz(quizId, flatAnswers, secondsElapsed);
      navigate(`/quiz/${quizId}/results`);
    } catch (err: any) {
      alert(err.message || 'Failed to submit quiz.');
      setSubmitting(false);
    }
  };

  if (loading || !quiz || questions.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-[#E8DED8]/50 rounded-lg w-48 mx-auto" />
          <div className="h-10 bg-[#E8DED8]/40 rounded-xl w-80 mx-auto" />
          <div className="h-64 bg-white border border-[#E8DED8] rounded-3xl mt-8" />
        </div>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const totalQ = questions.length;
  const progressPct = Math.round(((currentIndex + 1) / totalQ) * 100);
  const currentAnswerVal = answers[currentQ.question_id]?.user_answer;
  const isCurrentMarked = !!answers[currentQ.question_id]?.marked;

  const answeredCount = Object.values(answers).filter((a) => {
    if (Array.isArray(a.user_answer)) return a.user_answer.length > 0;
    return !!a.user_answer;
  }).length;
  const unansweredCount = totalQ - answeredCount;

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const qType = currentQ.type || currentQ.question_type || 'single_choice';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 animate-fade-in">
      {/* Top Header & Progress Bar */}
      <div className="bg-white rounded-2xl p-5 border border-[#E8DED8] shadow-soft-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center space-x-2 text-xs text-[#756C67]">
            <span className="font-bold text-[#C65D32] uppercase tracking-wider">Quiz Active</span>
            <span>•</span>
            <span className="font-semibold text-[#25211F]">{quiz.title}</span>
          </div>
          <div className="flex items-center space-x-3">
            <h2 className="text-xl font-extrabold text-[#25211F]">
              Question {currentIndex + 1} of {totalQ}
            </h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#FDF1EB] text-[#9E4525] font-bold border border-[#E98A61]/30">
              {progressPct}% Completed
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-4 w-full md:w-auto justify-between md:justify-end">
          {/* Timer */}
          <div className="flex items-center space-x-2 px-3.5 py-1.5 rounded-xl bg-[#F8F5F2] border border-[#E8DED8] text-xs font-bold text-[#25211F]">
            <Clock className="w-4 h-4 text-[#C65D32]" />
            <span>{formatTimer(secondsElapsed)}</span>
          </div>

          <button
            onClick={() => setShowSubmitModal(true)}
            className="px-5 py-2 rounded-xl bg-[#C65D32] hover:bg-[#9E4525] text-white text-xs font-bold shadow-sm transition-all"
          >
            Submit Quiz
          </button>
        </div>
      </div>

      {/* Progress Track */}
      <div className="w-full h-2 rounded-full bg-[#F8F5F2] border border-[#E8DED8] overflow-hidden">
        <div
          className="h-full bg-[#C65D32] rounded-full transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Main Question Card (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl p-7 sm:p-9 border border-[#E8DED8] shadow-soft-sm space-y-6">
            {/* Question Meta Bar */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                {currentQ.topic && (
                  <span className="px-3 py-1 rounded-lg bg-[#FDF1EB] text-[#9E4525] text-xs font-bold">
                    {currentQ.topic}
                  </span>
                )}
                {currentQ.difficulty && (
                  <span className="text-xs font-medium text-[#756C67]">
                    {currentQ.topic ? `• ${currentQ.difficulty}` : currentQ.difficulty}
                  </span>
                )}
                {qType === 'multiple_choice' && (
                  <span className="text-xs font-semibold text-[#C78A32] bg-[#FEF7EC] px-2 py-0.5 rounded">
                    Multiple Answers Allowed
                  </span>
                )}
              </div>

              {/* Mark for review toggle */}
              <button
                onClick={() => handleToggleMarkReview(currentQ.question_id)}
                className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                  isCurrentMarked
                    ? 'bg-[#FEF7EC] text-[#C78A32] border-[#C78A32]'
                    : 'bg-white text-[#756C67] border-[#E8DED8] hover:border-[#C78A32]'
                }`}
              >
                <Flag className={`w-3.5 h-3.5 ${isCurrentMarked ? 'fill-[#C78A32]' : ''}`} />
                <span>{isCurrentMarked ? 'Marked for Review' : 'Mark for Review'}</span>
              </button>
            </div>

            {/* Question Statement */}
            <h3 className="text-lg sm:text-xl font-bold text-[#25211F] leading-snug">
              {currentQ.question_text}
            </h3>

            {/* Large Option Cards - Canonical Structure */}
            <div className="space-y-3 pt-2">
              {currentQ.options.map((opt) => {
                const isSelected = Array.isArray(currentAnswerVal)
                  ? currentAnswerVal.includes(opt.id)
                  : currentAnswerVal === opt.id;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectOption(currentQ.question_id, opt.id, qType)}
                    className={`w-full p-4 sm:p-5 rounded-2xl border text-left transition-all flex items-center justify-between group ${
                      isSelected
                        ? 'border-2 border-[#C65D32] bg-[#FDF1EB] shadow-soft-sm'
                        : 'border-[#E8DED8] bg-[#FFFDFB] hover:border-[#C65D32]/50 hover:bg-[#FEF8F5]'
                    }`}
                  >
                    <div className="flex items-center space-x-3.5">
                      <span
                        className={`w-8 h-8 rounded-xl font-bold text-xs flex items-center justify-center transition-colors ${
                          isSelected
                            ? 'bg-[#C65D32] text-white'
                            : 'bg-white border border-[#E8DED8] text-[#756C67] group-hover:border-[#C65D32]'
                        }`}
                      >
                        {opt.id}
                      </span>
                      <span className={`text-sm sm:text-base font-semibold ${isSelected ? 'text-[#9E4525]' : 'text-[#25211F]'}`}>
                        {opt.text}
                      </span>
                    </div>

                    <div
                      className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                        isSelected
                          ? 'border-[#C65D32] bg-[#C65D32] text-white'
                          : 'border-[#E8DED8] bg-white group-hover:border-[#C65D32]'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl border border-[#E8DED8] bg-white text-xs font-bold text-[#25211F] hover:bg-[#F8F5F2] disabled:opacity-40 transition-colors shadow-soft-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            {currentIndex < totalQ - 1 ? (
              <button
                onClick={() => setCurrentIndex((prev) => Math.min(totalQ - 1, prev + 1))}
                className="inline-flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-[#25211F] hover:bg-black text-white text-xs font-bold transition-colors shadow-soft-sm"
              >
                <span>Next</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => setShowSubmitModal(true)}
                className="inline-flex items-center space-x-2 px-7 py-2.5 rounded-xl bg-[#C65D32] hover:bg-[#9E4525] text-white text-xs font-bold shadow-md shadow-[#C65D32]/30 transition-all"
              >
                <span>Submit Quiz</span>
                <CheckCircle className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Sidebar Question Palette (1 Col) */}
        <div className="lg:col-span-1">
          <QuestionPalette
            totalQuestions={totalQ}
            currentIndex={currentIndex}
            answers={answers}
            questionIds={questions.map((q) => q.question_id)}
            onSelect={(idx) => setCurrentIndex(idx)}
          />
        </div>
      </div>

      {/* Confirmation Submit Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-7 border border-[#E8DED8] shadow-soft-lg space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-[#FDF1EB] text-[#C65D32] flex items-center justify-center mx-auto">
              <CheckCircle className="w-6 h-6 stroke-[2.2]" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-xl font-extrabold text-[#25211F]">Submit Your Quiz?</h3>
              <p className="text-xs text-[#756C67]">
                Your answers will be evaluated deterministically against the document answer key.
              </p>
            </div>

            {/* Status Summary */}
            <div className="bg-[#FFFDFB] rounded-2xl p-4 border border-[#E8DED8] space-y-2 text-xs font-semibold">
              <div className="flex items-center justify-between text-[#25211F]">
                <span>Answered Questions:</span>
                <span className="font-bold text-[#3F7D58]">{answeredCount} / {totalQ}</span>
              </div>
              {unansweredCount > 0 && (
                <div className="flex items-center justify-between text-[#C94C4C]">
                  <span className="flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Unanswered Questions:</span>
                  </span>
                  <span className="font-bold">{unansweredCount}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-[#756C67] pt-1 border-t border-[#E8DED8]/60">
                <span>Time Spent:</span>
                <span>{formatTimer(secondsElapsed)}</span>
              </div>
            </div>

            {/* Buttons */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="w-full py-2.5 rounded-xl border border-[#E8DED8] text-xs font-bold text-[#756C67] hover:bg-[#F8F5F2]"
              >
                Return to Quiz
              </button>
              <button
                type="button"
                onClick={handleSubmitQuiz}
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-[#C65D32] hover:bg-[#9E4525] text-white text-xs font-bold shadow-sm shadow-[#C65D32]/30 transition-colors disabled:opacity-50"
              >
                {submitting ? 'Evaluating...' : 'Confirm Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
