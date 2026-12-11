import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Target, ArrowRight, AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';
import { api } from '../services/api';

export interface TopicItem {
  topic: string;
  totalQuestions: number;
  correctAnswers: number;
  accuracy: number;
  status?: 'strong' | 'moderate' | 'weak';
}

interface WeakAreasWidgetProps {
  topics: TopicItem[];
  showPracticeButton?: boolean;
}

export const WeakAreasWidget: React.FC<WeakAreasWidgetProps> = ({
  topics,
  showPracticeButton = true,
}) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handlePracticeWeak = async () => {
    try {
      setLoading(true);
      const res = await api.practiceWeakAreas();
      navigate(`/quiz/${res.quizId}`);
    } catch (err: any) {
      alert(err.message || 'Failed to start weak area practice session.');
    } finally {
      setLoading(false);
    }
  };

  if (!topics || topics.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-6 border border-[#E8DED8] text-center shadow-soft-sm">
        <Target className="w-8 h-8 text-[#C65D32] mx-auto mb-2 opacity-60" />
        <h4 className="text-sm font-bold text-[#25211F]">No Topic Data Yet</h4>
        <p className="text-xs text-[#756C67] mt-1">Complete your first quiz to identify your weak topics and focus areas.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-6 border border-[#E8DED8] shadow-soft-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-[#FDF1EB] flex items-center justify-center text-[#C65D32]">
            <Target className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#25211F]">Topic Mastery & Weak Areas</h3>
            <p className="text-xs text-[#756C67]">Identified from your question attempts</p>
          </div>
        </div>

        {showPracticeButton && (
          <button
            onClick={handlePracticeWeak}
            disabled={loading}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#C65D32] hover:bg-[#9E4525] text-white text-xs font-semibold transition-colors disabled:opacity-50 shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{loading ? 'Creating...' : 'Practice Weak Areas'}</span>
          </button>
        )}
      </div>

      <div className="space-y-4 mt-4">
        {topics.map((t) => {
          const isWeak = t.accuracy < 60;
          const isStrong = t.accuracy >= 75;

          let barColor = 'bg-[#C65D32]'; // rust
          if (isWeak) barColor = 'bg-[#C94C4C]'; // red
          if (isStrong) barColor = 'bg-[#3F7D58]'; // green

          return (
            <div key={t.topic} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold">
                <div className="flex items-center space-x-1.5">
                  {isWeak ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-[#C94C4C]" />
                  ) : isStrong ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#3F7D58]" />
                  ) : (
                    <div className="w-2 h-2 rounded-full bg-[#E98A61]" />
                  )}
                  <span className="text-[#25211F]">{t.topic}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[#756C67] font-normal">{t.correctAnswers}/{t.totalQuestions}</span>
                  <span className={`font-bold ${isWeak ? 'text-[#C94C4C]' : isStrong ? 'text-[#3F7D58]' : 'text-[#C65D32]'}`}>
                    {t.accuracy}%
                  </span>
                </div>
              </div>

              {/* Progress track */}
              <div className="w-full h-2 rounded-full bg-[#F8F5F2] overflow-hidden border border-[#E8DED8]/60">
                <div
                  className={`h-full rounded-full transition-all duration-700 ease-out ${barColor}`}
                  style={{ width: `${Math.max(4, t.accuracy)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
