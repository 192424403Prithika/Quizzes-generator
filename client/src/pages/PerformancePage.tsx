import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  BarChart, 
  Bar, 
  Cell 
} from 'recharts';
import { api } from '../services/api';
import { 
  BarChart3, 
  TrendingUp, 
  Award, 
  Target, 
  Sparkles, 
  AlertTriangle, 
  CheckCircle2, 
  ArrowRight,
  Layers,
  HelpCircle,
  Activity
} from 'lucide-react';

export const PerformancePage: React.FC = () => {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [practicingWeak, setPracticingWeak] = useState(false);

  useEffect(() => {
    loadPerformance();
  }, []);

  const loadPerformance = async () => {
    try {
      setLoading(true);
      const res = await api.getOverallAnalytics();
      setAnalytics(res.analytics);
    } catch (err) {
      console.error('Failed to load performance analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePracticeWeak = async () => {
    try {
      setPracticingWeak(true);
      const res = await api.practiceWeakAreas();
      navigate(`/quiz/${res.quizId}`);
    } catch (err: any) {
      alert(err.message || 'Failed to start weak practice session.');
    } finally {
      setPracticingWeak(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center">
        <div className="animate-pulse space-y-6">
          <div className="h-10 bg-[#E8DED8]/40 rounded-xl w-72 mx-auto" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 bg-[#E8DED8]/30 rounded-2xl" />
            ))}
          </div>
          <div className="h-80 bg-white border border-[#E8DED8] rounded-3xl" />
        </div>
      </div>
    );
  }

  if (!analytics || analytics.totalQuizzesCompleted === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-[#FDF1EB] text-[#C65D32] flex items-center justify-center mx-auto shadow-sm">
          <Activity className="w-8 h-8 stroke-[2.2]" />
        </div>
        <h2 className="text-2xl font-extrabold text-[#25211F]">No Performance Data Yet</h2>
        <p className="text-sm text-[#756C67] max-w-md mx-auto">
          Complete your first quiz to unlock comprehensive performance insights, score trend analytics, and topic mastery rankings.
        </p>
        <Link
          to="/upload"
          className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-[#C65D32] text-white text-xs font-bold shadow-sm"
        >
          <span>Upload PDF / DOCX</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const scoreTrendData = analytics.scoreTrend.map((pt: any) => ({
    name: pt.date,
    score: pt.percentage,
    title: pt.title,
  }));

  const topicChartData = analytics.topics.map((t: any) => ({
    name: t.topic,
    accuracy: t.accuracy,
    total: t.totalQuestions,
    correct: t.correctAnswers,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-2 border-b border-[#E8DED8]">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#FDF1EB] text-[#9E4525] text-xs font-bold uppercase tracking-wider mb-2">
            <BarChart3 className="w-3.5 h-3.5 text-[#C65D32]" />
            <span>Mastery Analytics</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#25211F]">
            Performance Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-[#756C67] mt-1">
            Real-time analytics and personalized learning insights derived from your quiz attempts.
          </p>
        </div>

        <button
          onClick={handlePracticeWeak}
          disabled={practicingWeak}
          className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-[#C65D32] hover:bg-[#9E4525] text-white text-xs font-bold shadow-md shadow-[#C65D32]/25 transition-all disabled:opacity-50"
        >
          <Sparkles className="w-4 h-4" />
          <span>{practicingWeak ? 'Building Session...' : 'Practice Weak Areas'}</span>
        </button>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#E8DED8] shadow-soft-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-[#756C67]">Average Score</span>
          <div className="text-2xl font-extrabold text-[#25211F] mt-1">
            {analytics.averageScorePercentage}%
          </div>
          <span className="text-xs text-[#756C67]">Across all attempts</span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#E8DED8] shadow-soft-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-[#756C67]">Best Score</span>
          <div className="text-2xl font-extrabold text-[#3F7D58] mt-1">
            {analytics.bestScorePercentage}%
          </div>
          <span className="text-xs text-[#756C67]">Peak performance</span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#E8DED8] shadow-soft-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-[#756C67]">Lowest Score</span>
          <div className="text-2xl font-extrabold text-[#C94C4C] mt-1">
            {analytics.lowestScorePercentage}%
          </div>
          <span className="text-xs text-[#756C67]">Baseline attempt</span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#E8DED8] shadow-soft-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-[#756C67]">Strongest Area</span>
          <div className="text-lg font-extrabold text-[#3F7D58] truncate mt-1" title={analytics.strongestTopic?.topic}>
            {analytics.strongestTopic?.topic || 'N/A'}
          </div>
          <span className="text-xs text-[#756C67]">{analytics.strongestTopic?.accuracy}% accuracy</span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#E8DED8] shadow-soft-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-[#756C67]">Weakest Area</span>
          <div className="text-lg font-extrabold text-[#C94C4C] truncate mt-1" title={analytics.weakestTopic?.topic}>
            {analytics.weakestTopic?.topic || 'None'}
          </div>
          <span className="text-xs text-[#756C67]">{analytics.weakestTopic?.accuracy}% accuracy</span>
        </div>
      </div>

      {/* Two Main Charts: Score Trend Line Chart + Topic Accuracy Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Score Trend */}
        <div className="bg-white rounded-3xl p-6 border border-[#E8DED8] shadow-soft-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-5 h-5 text-[#C65D32]" />
              <h3 className="text-base font-bold text-[#25211F]">Score Trend Over Time</h3>
            </div>
            <span className="text-xs text-[#756C67]">Performance progression</span>
          </div>

          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={scoreTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F2ECE8" vertical={false} />
                <XAxis dataKey="name" stroke="#756C67" fontSize={11} />
                <YAxis stroke="#756C67" fontSize={11} domain={[0, 100]} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '12px',
                    borderColor: '#E8DED8',
                    fontSize: '12px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                  }}
                  formatter={(val: any) => [`${val}%`, 'Accuracy']}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#C65D32"
                  strokeWidth={3}
                  dot={{ fill: '#C65D32', r: 5 }}
                  activeDot={{ r: 7 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Topic Accuracy Bar Chart */}
        <div className="bg-white rounded-3xl p-6 border border-[#E8DED8] shadow-soft-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-[#C65D32]" />
              <h3 className="text-base font-bold text-[#25211F]">Topic Accuracy Ranking</h3>
            </div>
            <span className="text-xs text-[#756C67]">Ranked weakest to strongest</span>
          </div>

          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topicChartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F2ECE8" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} unit="%" stroke="#756C67" fontSize={11} />
                <YAxis dataKey="name" type="category" stroke="#756C67" fontSize={10} width={110} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '12px',
                    borderColor: '#E8DED8',
                    fontSize: '12px',
                  }}
                  formatter={(val: any) => [`${val}%`, 'Accuracy']}
                />
                <Bar dataKey="accuracy" radius={[0, 6, 6, 0]}>
                  {topicChartData.map((entry: any, index: number) => {
                    let color = '#C65D32'; // rust
                    if (entry.accuracy >= 75) color = '#3F7D58'; // green
                    else if (entry.accuracy < 60) color = '#C94C4C'; // red
                    return <Cell key={`cell-${index}`} fill={color} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Personalized Insights Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Where You're Lagging */}
        <div className="bg-[#FEF8F5] rounded-3xl p-7 border border-[#E98A61]/35 shadow-soft-sm space-y-4">
          <div className="flex items-center space-x-2 text-[#9E4525]">
            <AlertTriangle className="w-5 h-5 text-[#C94C4C]" />
            <h3 className="text-base font-bold">Where You're Lagging</h3>
          </div>
          <p className="text-xs text-[#756C67]">
            Topics and sub-concepts where accuracy is below mastery threshold. Focus your revisions here:
          </p>

          <div className="space-y-4">
            {analytics.laggingInsights && analytics.laggingInsights.length > 0 ? (
              analytics.laggingInsights.map((insight: any, idx: number) => (
                <div key={idx} className="bg-white rounded-2xl p-4 border border-[#E8DED8] space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#C94C4C]">⚠ {insight.topic}</span>
                    <span className="text-[#25211F]">{insight.accuracy}% Accuracy</span>
                  </div>
                  <p className="text-xs text-[#756C67]">
                    You answered {insight.incorrectCount} out of {insight.totalCount} questions incorrectly.
                  </p>
                  <div className="pt-2 border-t border-[#E8DED8]/60">
                    <span className="text-[11px] font-bold text-[#25211F]">Focus on:</span>
                    <ul className="mt-1 space-y-1 text-xs text-[#756C67]">
                      {insight.focusAreas.map((concept: string, cIdx: number) => (
                        <li key={cIdx} className="flex items-center space-x-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#C65D32]" />
                          <span>{concept}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-white rounded-2xl p-6 text-center border border-[#E8DED8]">
                <CheckCircle2 className="w-6 h-6 text-[#3F7D58] mx-auto mb-1" />
                <p className="text-xs font-bold text-[#25211F]">No lagging topics detected!</p>
                <p className="text-[11px] text-[#756C67] mt-0.5">Your accuracy across all categories exceeds 65%.</p>
              </div>
            )}
          </div>
        </div>

        {/* What You're Doing Well */}
        <div className="bg-[#FFFDFB] rounded-3xl p-7 border border-[#3F7D58]/30 shadow-soft-sm space-y-4">
          <div className="flex items-center space-x-2 text-[#3F7D58]">
            <Award className="w-5 h-5" />
            <h3 className="text-base font-bold text-[#25211F]">What You're Doing Well</h3>
          </div>
          <p className="text-xs text-[#756C67]">
            Strong concept domains where you consistently score above 75%:
          </p>

          <div className="space-y-4">
            {analytics.strengthInsights && analytics.strengthInsights.length > 0 ? (
              analytics.strengthInsights.map((strength: any, idx: number) => (
                <div key={idx} className="bg-white rounded-2xl p-4 border border-[#3F7D58]/30 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#3F7D58]">✓ {strength.topic}</span>
                    <span className="text-[#25211F]">{strength.accuracy}% Accuracy</span>
                  </div>
                  <div className="pt-2 border-t border-[#E8DED8]/60">
                    <span className="text-[11px] font-bold text-[#25211F]">Keep practicing:</span>
                    <ul className="mt-1 space-y-1 text-xs text-[#756C67]">
                      {strength.concepts.map((concept: string, cIdx: number) => (
                        <li key={cIdx} className="flex items-center space-x-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#3F7D58]" />
                          <span>{concept}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-white rounded-2xl p-6 text-center border border-[#E8DED8]">
                <Target className="w-6 h-6 text-[#C65D32] mx-auto mb-1 opacity-60" />
                <p className="text-xs font-bold text-[#25211F]">Continue practicing to unlock strengths!</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Difficulty & Question Type Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Difficulty Analysis */}
        <div className="bg-white rounded-3xl p-6 border border-[#E8DED8] shadow-soft-sm space-y-3">
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-[#C65D32]" />
            <h3 className="text-sm font-bold text-[#25211F]">Difficulty Analysis</h3>
          </div>
          <div className="space-y-3 pt-1">
            {analytics.difficultyBreakdown?.map((item: any) => (
              <div key={item.difficulty} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#25211F]">{item.difficulty}</span>
                  <span className="font-bold text-[#756C67]">{item.accuracy}% ({item.correct}/{item.total})</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#F8F5F2] overflow-hidden border border-[#E8DED8]/60">
                  <div
                    className="h-full bg-[#C65D32] rounded-full transition-all duration-500"
                    style={{ width: `${item.accuracy}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Question Type Analysis */}
        <div className="bg-white rounded-3xl p-6 border border-[#E8DED8] shadow-soft-sm space-y-3">
          <div className="flex items-center space-x-2">
            <HelpCircle className="w-4 h-4 text-[#C65D32]" />
            <h3 className="text-sm font-bold text-[#25211F]">Question Type Performance</h3>
          </div>
          <div className="space-y-3 pt-1">
            {analytics.questionTypeBreakdown?.map((item: any) => (
              <div key={item.type} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#25211F]">{item.type}</span>
                  <span className="font-bold text-[#756C67]">{item.accuracy}% ({item.correct}/{item.total})</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#F8F5F2] overflow-hidden border border-[#E8DED8]/60">
                  <div
                    className="h-full bg-[#E98A61] rounded-full transition-all duration-500"
                    style={{ width: `${item.accuracy}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
