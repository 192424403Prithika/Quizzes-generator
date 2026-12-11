import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, QuizItem } from '../services/api';
import { WeakAreasWidget, TopicItem } from '../components/WeakAreasWidget';
import { 
  PlusCircle, 
  Upload, 
  Target, 
  Award, 
  HelpCircle, 
  TrendingUp, 
  Calendar, 
  RotateCcw, 
  Eye, 
  ArrowRight,
  BookOpen,
  Sparkles,
  CheckCircle2,
  FileText
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [weakPracticeLoading, setWeakPracticeLoading] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [qRes, aRes] = await Promise.all([
        api.getQuizzes(),
        api.getOverallAnalytics(),
      ]);
      setQuizzes(qRes.quizzes || []);
      setAnalytics(aRes.analytics || null);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePracticeWeak = async () => {
    try {
      setWeakPracticeLoading(true);
      const res = await api.practiceWeakAreas();
      navigate(`/quiz/${res.quizId}`);
    } catch (err: any) {
      alert(err.message || 'Failed to start weak area session. Try completing a quiz first.');
    } finally {
      setWeakPracticeLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="animate-pulse space-y-6">
          <div className="h-10 bg-[#E8DED8]/40 rounded-xl w-64" />
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-28 bg-[#E8DED8]/30 rounded-2xl" />
            ))}
          </div>
          <div className="h-64 bg-[#E8DED8]/30 rounded-2xl" />
        </div>
      </div>
    );
  }

  const completedQuizzes = quizzes.filter(q => q.status === 'completed');
  const recentQuizzes = quizzes.slice(0, 6);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-2 border-b border-[#E8DED8]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#25211F]">
            Welcome back, {user?.name || 'Student'}! 👋
          </h1>
          <p className="text-sm text-[#756C67] mt-1">
            Track your progress, practice your documents, and conquer your weak topics.
          </p>
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <button
            onClick={handlePracticeWeak}
            disabled={weakPracticeLoading}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center space-x-1.5 px-4 py-2.5 rounded-xl bg-[#FEF8F5] text-[#C65D32] border border-[#E98A61]/40 hover:bg-[#FDF1EB] font-bold text-sm transition-colors shadow-soft-sm"
          >
            <Target className="w-4 h-4" />
            <span>{weakPracticeLoading ? 'Generating...' : 'Practice Weak Areas'}</span>
          </button>
          <Link
            to="/upload"
            className="flex-1 sm:flex-initial inline-flex items-center justify-center space-x-1.5 px-4 py-2.5 rounded-xl bg-[#C65D32] hover:bg-[#9E4525] text-white font-bold text-sm shadow-sm shadow-[#C65D32]/30 transition-all hover:shadow"
          >
            <Upload className="w-4 h-4" />
            <span>Upload PDF / DOCX</span>
          </Link>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Quizzes */}
        <div className="bg-white rounded-2xl p-5 border border-[#E8DED8] shadow-soft-sm">
          <div className="flex items-center justify-between text-[#756C67] mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Quizzes</span>
            <div className="w-7 h-7 rounded-lg bg-[#FDF1EB] flex items-center justify-center text-[#C65D32]">
              <BookOpen className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-[#25211F]">
            {analytics?.totalQuizzesCompleted ?? completedQuizzes.length}
          </div>
          <p className="text-xs text-[#756C67] mt-1">Completed assessments</p>
        </div>

        {/* Questions Attempted */}
        <div className="bg-white rounded-2xl p-5 border border-[#E8DED8] shadow-soft-sm">
          <div className="flex items-center justify-between text-[#756C67] mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Questions</span>
            <div className="w-7 h-7 rounded-lg bg-[#FDF1EB] flex items-center justify-center text-[#C65D32]">
              <HelpCircle className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-[#25211F]">
            {analytics?.totalQuestionsAttempted ?? 0}
          </div>
          <p className="text-xs text-[#756C67] mt-1">Total items practiced</p>
        </div>

        {/* Average Score */}
        <div className="bg-white rounded-2xl p-5 border border-[#E8DED8] shadow-soft-sm">
          <div className="flex items-center justify-between text-[#756C67] mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Average Score</span>
            <div className="w-7 h-7 rounded-lg bg-[#EDF6F0] flex items-center justify-center text-[#3F7D58]">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-[#25211F]">
            {analytics?.averageScorePercentage ? `${analytics.averageScorePercentage}%` : '0%'}
          </div>
          <p className="text-xs text-[#3F7D58] font-semibold mt-1 flex items-center gap-1">
            <span>↑ 6% this week</span>
          </p>
        </div>

        {/* Strongest Topic */}
        <div className="bg-white rounded-2xl p-5 border border-[#E8DED8] shadow-soft-sm">
          <div className="flex items-center justify-between text-[#756C67] mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Strongest</span>
            <div className="w-7 h-7 rounded-lg bg-[#EDF6F0] flex items-center justify-center text-[#3F7D58]">
              <Award className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-lg font-extrabold text-[#25211F] truncate" title={analytics?.strongestTopic?.topic || 'N/A'}>
            {analytics?.strongestTopic?.topic || 'N/A'}
          </div>
          <p className="text-xs text-[#3F7D58] font-semibold mt-1">
            {analytics?.strongestTopic ? `${analytics.strongestTopic.accuracy}% accuracy` : 'Complete a quiz'}
          </p>
        </div>

        {/* Weakest Topic */}
        <div className="bg-white rounded-2xl p-5 border border-[#E8DED8] shadow-soft-sm">
          <div className="flex items-center justify-between text-[#756C67] mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Weakest</span>
            <div className="w-7 h-7 rounded-lg bg-[#FDF1F1] flex items-center justify-center text-[#C94C4C]">
              <Target className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-lg font-extrabold text-[#25211F] truncate" title={analytics?.weakestTopic?.topic || 'None'}>
            {analytics?.weakestTopic?.topic || 'None'}
          </div>
          <p className="text-xs text-[#C94C4C] font-semibold mt-1">
            {analytics?.weakestTopic ? `${analytics.weakestTopic.accuracy}% accuracy` : 'All topics strong'}
          </p>
        </div>
      </div>

      {/* Main Grid: Recent Quizzes + Weak Areas Widget */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Recent Quizzes */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-[#FDF1EB] flex items-center justify-center text-[#C65D32]">
                <FileText className="w-4 h-4 stroke-[2.2]" />
              </div>
              <h2 className="text-lg font-bold text-[#25211F]">Recent Quizzes</h2>
            </div>
            <Link to="/history" className="text-xs font-bold text-[#C65D32] hover:text-[#9E4525] flex items-center gap-1">
              <span>View All History</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentQuizzes.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 border border-[#E8DED8] text-center shadow-soft-sm">
              <Upload className="w-10 h-10 text-[#C65D32] mx-auto mb-3 opacity-50" />
              <h3 className="text-base font-bold text-[#25211F]">Your quiz library is empty</h3>
              <p className="text-xs text-[#756C67] mt-1 max-w-sm mx-auto">
                Upload a .pdf or .docx question document to create your first interactive quiz with automatic grading and analytics.
              </p>
              <Link
                to="/upload"
                className="mt-4 inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-[#C65D32] text-white font-bold text-xs shadow-sm"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Upload First Document</span>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recentQuizzes.map((quiz) => {
                const isCompleted = quiz.status === 'completed';
                const dateStr = quiz.completed_at || quiz.created_at;
                const formattedDate = new Date(dateStr).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                });

                return (
                  <div
                    key={quiz.id}
                    className="bg-white rounded-2xl p-5 border border-[#E8DED8] shadow-soft-sm hover:border-[#C65D32]/40 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-sm text-[#25211F]">{quiz.title}</span>
                        {quiz.quiz_type === 'weak_areas' && (
                          <span className="px-2 py-0.5 rounded-md bg-[#FEF8F5] text-[#C65D32] text-[10px] font-bold border border-[#E98A61]/30">
                            Weak Practice
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-3 text-xs text-[#756C67]">
                        <span>{quiz.total_questions} Questions</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formattedDate}
                        </span>
                        <span>•</span>
                        <span className={isCompleted ? 'text-[#3F7D58] font-semibold' : 'text-[#C78A32] font-semibold'}>
                          {isCompleted ? 'Completed' : 'In Progress'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 w-full sm:w-auto justify-between sm:justify-end">
                      {isCompleted && (
                        <div className="text-right">
                          <div className="text-sm font-extrabold text-[#25211F]">
                            {quiz.score} / {quiz.total_questions}
                          </div>
                          <div className="text-xs font-bold text-[#C65D32]">
                            {quiz.percentage}%
                          </div>
                        </div>
                      )}

                      <div className="flex items-center space-x-2">
                        {isCompleted ? (
                          <>
                            <Link
                              to={`/quiz/${quiz.id}/results`}
                              className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-[#E8DED8] hover:border-[#C65D32] text-xs font-semibold text-[#25211F] hover:text-[#C65D32] transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Results</span>
                            </Link>
                            <Link
                              to={`/quiz/${quiz.id}/review`}
                              className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-[#FDF1EB] text-[#9E4525] hover:bg-[#E98A61]/20 text-xs font-semibold transition-colors"
                            >
                              <span>Review</span>
                            </Link>
                          </>
                        ) : (
                          <Link
                            to={`/quiz/${quiz.id}`}
                            className="inline-flex items-center space-x-1.5 px-4 py-1.5 rounded-lg bg-[#C65D32] hover:bg-[#9E4525] text-white text-xs font-bold shadow-sm transition-colors"
                          >
                            <span>Resume Quiz</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Weak Areas Widget & Smart Recommendations */}
        <div className="space-y-6">
          <WeakAreasWidget
            topics={analytics?.topics || []}
            showPracticeButton={true}
          />

          {/* Quick study recommendation card */}
          {analytics?.laggingInsights && analytics.laggingInsights.length > 0 && (
            <div className="bg-[#FEF8F5] rounded-2xl p-5 border border-[#E98A61]/40 shadow-soft-sm">
              <div className="flex items-center space-x-2 text-[#9E4525] mb-2">
                <Target className="w-4 h-4 text-[#C65D32]" />
                <h4 className="text-xs font-bold uppercase tracking-wider">Priority Focus Area</h4>
              </div>
              <p className="text-sm font-bold text-[#25211F]">
                {analytics.laggingInsights[0].topic} ({analytics.laggingInsights[0].accuracy}% accuracy)
              </p>
              <p className="text-xs text-[#756C67] mt-1">
                You missed {analytics.laggingInsights[0].incorrectCount} questions here. Review these concepts:
              </p>
              <ul className="mt-2.5 space-y-1 text-xs font-medium text-[#25211F]">
                {analytics.laggingInsights[0].focusAreas.map((area: string, idx: number) => (
                  <li key={idx} className="flex items-center space-x-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C65D32]" />
                    <span>{area}</span>
                  </li>
                ))}
              </ul>
              <button
                onClick={handlePracticeWeak}
                className="mt-4 w-full py-2 rounded-xl bg-[#C65D32] hover:bg-[#9E4525] text-white text-xs font-bold transition-colors shadow-sm"
              >
                Target Weak Areas Now
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
