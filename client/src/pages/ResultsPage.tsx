import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { api, QuizItem, QuizTakingQuestion } from '../services/api';
import { ScoreRing } from '../components/ScoreRing';
import { WeakAreasWidget } from '../components/WeakAreasWidget';
import { 
  Sparkles, 
  RotateCcw, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Target, 
  ArrowRight, 
  Eye, 
  Clock, 
  Award,
  AlertTriangle
} from 'lucide-react';

export const ResultsPage: React.FC = () => {
  const { quizId } = useParams<{ quizId: string }>();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState<QuizItem | null>(null);
  const [questions, setQuestions] = useState<QuizTakingQuestion[]>([]);
  const [topics, setTopics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    if (quizId) {
      loadResults(quizId);
    }
  }, [quizId]);

  const loadResults = async (id: string) => {
    try {
      setLoading(true);
      const res = await api.getQuizResults(id);
      setQuiz(res.quiz);
      setQuestions(res.questions);
      setTopics(res.topics || []);

      // Trigger celebratory confetti if score >= 70
      if (res.quiz.percentage >= 70) {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#C65D32', '#E98A61', '#3F7D58', '#C78A32'],
        });
      }
    } catch (err) {
      console.error('Failed to load results:', err);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleRetake = async () => {
    if (!quizId) return;
    try {
      setRetrying(true);
      const res = await api.retakeQuiz(quizId);
      navigate(`/quiz/${res.quizId}`);
    } catch (err: any) {
      alert(err.message || 'Failed to retake quiz.');
    } finally {
      setRetrying(false);
    }
  };

  const handleRetryIncorrect = async () => {
    if (!quizId) return;
    try {
      setRetrying(true);
      const res = await api.retryIncorrect(quizId);
      navigate(`/quiz/${res.quizId}`);
    } catch (err: any) {
      alert(err.message || 'No incorrect questions to retry!');
    } finally {
      setRetrying(false);
    }
  };

  const handlePracticeWeak = async () => {
    try {
      setRetrying(true);
      const res = await api.practiceWeakAreas();
      navigate(`/quiz/${res.quizId}`);
    } catch (err: any) {
      alert(err.message || 'Failed to generate weak areas quiz.');
    } finally {
      setRetrying(false);
    }
  };

  if (loading || !quiz) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="animate-pulse space-y-4">
          <div className="h-10 bg-[#E8DED8]/40 rounded-xl w-64 mx-auto" />
          <div className="h-44 bg-white rounded-3xl border border-[#E8DED8] mt-6" />
        </div>
      </div>
    );
  }

  const accuracyFormatted = quiz.percentage.toFixed(1);
  const formattedMinutes = Math.round(quiz.time_spent_seconds / 60);

  // Group topics for weak area widget
  const mappedTopics = topics.map((t) => ({
    topic: t.topic,
    totalQuestions: t.total,
    correctAnswers: t.correct,
    accuracy: t.accuracy,
    status: t.accuracy >= 75 ? 'strong' : t.accuracy < 60 ? 'weak' : 'moderate',
  }));

  const wrongCount = quiz.wrong_count || 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      {/* Celebration Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#FDF1EB] text-[#9E4525] text-xs font-bold uppercase tracking-wider mb-1">
          <Sparkles className="w-3.5 h-3.5 text-[#C65D32]" />
          <span>Evaluation Complete</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#25211F]">
          Quiz Complete 🎉
        </h1>
        <p className="text-xs sm:text-sm text-[#756C67]">
          {quiz.title} • Authoritative deterministic evaluation
        </p>
      </div>

      {/* Hero Score Card */}
      <div className="bg-white rounded-3xl p-8 border border-[#E8DED8] shadow-soft-sm flex flex-col md:flex-row items-center justify-around gap-8 text-center md:text-left">
        {/* Ring Chart */}
        <div>
          <ScoreRing
            percentage={quiz.percentage}
            size={180}
            strokeWidth={14}
            sublabel="Overall Score"
          />
        </div>

        {/* Stats Summary */}
        <div className="space-y-4 max-w-sm">
          <div>
            <h3 className="text-2xl font-extrabold text-[#25211F]">
              {quiz.score} / {quiz.total_questions} Correct
            </h3>
            <p className="text-xs text-[#756C67] mt-0.5">
              Accuracy rate: <span className="font-bold text-[#25211F]">{accuracyFormatted}%</span>
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-2xl bg-[#EDF6F0] border border-[#3F7D58]/20 text-center">
              <div className="flex items-center justify-center space-x-1 text-[#3F7D58] mb-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span className="text-[10px] font-bold uppercase">Correct</span>
              </div>
              <span className="text-lg font-extrabold text-[#3F7D58]">{quiz.correct_count}</span>
            </div>

            <div className="p-3 rounded-2xl bg-[#FDF1F1] border border-[#C94C4C]/20 text-center">
              <div className="flex items-center justify-center space-x-1 text-[#C94C4C] mb-1">
                <XCircle className="w-3.5 h-3.5" />
                <span className="text-[10px] font-bold uppercase">Incorrect</span>
              </div>
              <span className="text-lg font-extrabold text-[#C94C4C]">{quiz.wrong_count}</span>
            </div>

            <div className="p-3 rounded-2xl bg-[#F8F5F2] border border-[#E8DED8] text-center">
              <div className="flex items-center justify-center space-x-1 text-[#756C67] mb-1">
                <HelpCircle className="w-3.5 h-3.5" />
                <span className="text-[10px] font-bold uppercase">Skipped</span>
              </div>
              <span className="text-lg font-extrabold text-[#25211F]">{quiz.unanswered_count}</span>
            </div>
          </div>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-col space-y-2.5 w-full md:w-auto">
          <Link
            to={`/quiz/${quiz.id}/review`}
            className="w-full inline-flex items-center justify-center space-x-2 px-6 py-3 rounded-xl bg-[#C65D32] hover:bg-[#9E4525] text-white text-xs font-bold shadow-sm shadow-[#C65D32]/30 transition-all"
          >
            <Eye className="w-4 h-4" />
            <span>Question-by-Question Review</span>
          </Link>

          {wrongCount > 0 && (
            <button
              onClick={handleRetryIncorrect}
              disabled={retrying}
              className="w-full inline-flex items-center justify-center space-x-2 px-6 py-2.5 rounded-xl bg-[#FEF8F5] border border-[#E98A61]/40 hover:bg-[#FDF1EB] text-[#C65D32] text-xs font-bold transition-colors disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry Incorrect Questions ({wrongCount})</span>
            </button>
          )}

          <button
            onClick={handleRetake}
            disabled={retrying}
            className="w-full inline-flex items-center justify-center space-x-2 px-6 py-2.5 rounded-xl bg-white border border-[#E8DED8] hover:bg-[#F8F5F2] text-[#25211F] text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#756C67]" />
            <span>Retake Full Quiz</span>
          </button>
        </div>
      </div>

      {/* Weak Areas Analysis Component */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <WeakAreasWidget
            topics={mappedTopics as any}
            showPracticeButton={false}
          />
        </div>

        {/* Next Steps Card */}
        <div className="space-y-4">
          <div className="bg-[#FEF8F5] rounded-3xl p-6 border border-[#E98A61]/35 shadow-soft-sm space-y-4">
            <div className="flex items-center space-x-2 text-[#9E4525]">
              <Target className="w-5 h-5 text-[#C65D32]" />
              <h3 className="text-sm font-bold">Personalized Next Steps</h3>
            </div>
            <p className="text-xs text-[#756C67] leading-relaxed">
              We've identified your missed questions and low-scoring topics. Practice now to turn weak spots into strengths.
            </p>
            <button
              onClick={handlePracticeWeak}
              disabled={retrying}
              className="w-full py-3 rounded-xl bg-[#C65D32] hover:bg-[#9E4525] text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center space-x-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>Practice My Weak Areas</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <Link
              to="/dashboard"
              className="w-full inline-flex items-center justify-center py-2 text-xs font-semibold text-[#756C67] hover:text-[#25211F]"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
