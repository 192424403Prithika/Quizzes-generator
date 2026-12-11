import React from 'react';
import { Flag, Check } from 'lucide-react';

interface QuestionPaletteProps {
  totalQuestions: number;
  currentIndex: number;
  answers: Record<string, { user_answer: string; marked: boolean }>;
  questionIds: string[];
  onSelect: (index: number) => void;
}

export const QuestionPalette: React.FC<QuestionPaletteProps> = ({
  totalQuestions,
  currentIndex,
  answers,
  questionIds,
  onSelect,
}) => {
  let answeredCount = 0;
  let markedCount = 0;

  questionIds.forEach((qId) => {
    const item = answers[qId];
    if (item?.user_answer) answeredCount++;
    if (item?.marked) markedCount++;
  });

  const remainingCount = totalQuestions - answeredCount;

  return (
    <div className="bg-white rounded-2xl border border-[#E8DED8] p-5 shadow-soft-sm">
      <h4 className="text-xs font-bold uppercase tracking-wider text-[#756C67] mb-3">
        Question Overview
      </h4>

      {/* Grid of question buttons */}
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: totalQuestions }, (_, i) => {
          const qId = questionIds[i];
          const item = answers[qId];
          const isCurrent = i === currentIndex;
          const isAnswered = !!item?.user_answer;
          const isMarked = !!item?.marked;

          let btnClass = 'bg-[#F8F5F2] text-[#756C67] border-transparent hover:border-[#C65D32]/50';

          if (isCurrent) {
            btnClass = 'bg-[#C65D32] text-white font-bold ring-2 ring-[#C65D32]/30 shadow-sm';
          } else if (isMarked) {
            btnClass = 'bg-[#FEF7EC] text-[#C78A32] border-[#C78A32] font-semibold';
          } else if (isAnswered) {
            btnClass = 'bg-[#EDF6F0] text-[#3F7D58] border-[#3F7D58]/40 font-semibold';
          }

          return (
            <button
              key={i}
              onClick={() => onSelect(i)}
              className={`relative h-10 rounded-xl text-xs font-semibold flex items-center justify-center border transition-all duration-150 ${btnClass}`}
              title={`Question ${i + 1}${isAnswered ? ' (Answered)' : ''}${isMarked ? ' (Marked for review)' : ''}`}
            >
              <span>{i + 1}</span>
              {isMarked && !isCurrent && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#C78A32] border border-white" />
              )}
              {isAnswered && !isCurrent && !isMarked && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#3F7D58] border border-white" />
              )}
            </button>
          );
        })}
      </div>

      {/* Legend & stats */}
      <div className="mt-5 pt-4 border-t border-[#E8DED8] space-y-2 text-xs">
        <div className="flex items-center justify-between text-[#756C67]">
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#3F7D58]" />
            <span>Answered</span>
          </div>
          <span className="font-semibold text-[#25211F]">{answeredCount}</span>
        </div>

        <div className="flex items-center justify-between text-[#756C67]">
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#C78A32]" />
            <span>Marked for Review</span>
          </div>
          <span className="font-semibold text-[#25211F]">{markedCount}</span>
        </div>

        <div className="flex items-center justify-between text-[#756C67]">
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#C65D32]" />
            <span>Current Question</span>
          </div>
          <span className="font-semibold text-[#25211F]">#{currentIndex + 1}</span>
        </div>

        <div className="flex items-center justify-between text-[#756C67]">
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E8DED8]" />
            <span>Unanswered</span>
          </div>
          <span className="font-semibold text-[#25211F]">{remainingCount}</span>
        </div>
      </div>
    </div>
  );
};
