import React, { useState } from 'react';
import { X, Plus, Trash2, CheckCircle, Save } from 'lucide-react';
import { QuestionItem, QuestionOption } from '../services/api';

interface EditQuestionModalProps {
  question: QuestionItem;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: Partial<QuestionItem>) => Promise<void>;
}

export const EditQuestionModal: React.FC<EditQuestionModalProps> = ({
  question,
  isOpen,
  onClose,
  onSave,
}) => {
  const [questionText, setQuestionText] = useState(question.question_text);
  const [options, setOptions] = useState<QuestionOption[]>(
    Array.isArray(question.options)
      ? question.options.map((opt: any, idx) => {
          if (typeof opt === 'object' && opt.id && opt.text !== undefined) return opt;
          return { id: String.fromCharCode(65 + idx), text: String(opt) };
        })
      : []
  );

  const initialCorrect = Array.isArray(question.correct_answer)
    ? question.correct_answer[0] || 'A'
    : question.correct_answer || 'A';

  const [correctAnswer, setCorrectAnswer] = useState(initialCorrect);
  const [topic, setTopic] = useState(question.topic || '');
  const [difficulty, setDifficulty] = useState<any>(question.difficulty || '');
  const [explanation, setExplanation] = useState(question.explanation || '');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleOptionChange = (index: number, val: string) => {
    const updated = [...options];
    updated[index] = { ...updated[index], text: val };
    setOptions(updated);
  };

  const handleAddOption = () => {
    const nextLetter = String.fromCharCode(65 + options.length);
    setOptions([...options, { id: nextLetter, text: 'New Choice' }]);
  };

  const handleRemoveOption = (index: number) => {
    setOptions(options.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await onSave({
        question_text: questionText,
        options,
        correct_answer: [correctAnswer.toUpperCase()],
        topic,
        difficulty,
        explanation,
      });
      onClose();
    } catch (err: any) {
      alert(err.message || 'Failed to update question.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col border border-[#E8DED8] shadow-soft-lg overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E8DED8] flex items-center justify-between bg-[#FFFDFB]">
          <div>
            <h3 className="text-base font-bold text-[#25211F]">Edit Question #{question.question_number}</h3>
            <p className="text-xs text-[#756C67]">Refine question wording, options, or answer key</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#756C67] hover:bg-[#F8F5F2] hover:text-[#25211F]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Question Text */}
          <div>
            <label className="block text-xs font-bold text-[#25211F] mb-1">
              Question Statement
            </label>
            <textarea
              rows={3}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              required
              className="w-full text-sm p-3 rounded-xl border border-[#E8DED8] focus:border-[#C65D32] focus:ring-2 focus:ring-[#C65D32]/20 outline-none text-[#25211F]"
            />
          </div>

          {/* Options */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-bold text-[#25211F]">
                Answer Options
              </label>
              <button
                type="button"
                onClick={handleAddOption}
                className="inline-flex items-center space-x-1 text-xs font-semibold text-[#C65D32] hover:text-[#9E4525]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Choice</span>
              </button>
            </div>
            <div className="space-y-2">
              {options.map((opt, idx) => (
                <div key={opt.id} className="flex items-center space-x-2">
                  <span className="w-7 h-7 rounded-lg bg-[#FDF1EB] text-[#9E4525] font-bold flex items-center justify-center text-xs flex-shrink-0">
                    {opt.id}
                  </span>
                  <input
                    type="text"
                    value={opt.text}
                    onChange={(e) => handleOptionChange(idx, e.target.value)}
                    className="flex-1 text-xs p-2.5 rounded-lg border border-[#E8DED8] focus:border-[#C65D32] outline-none text-[#25211F]"
                  />
                  <button
                    type="button"
                    onClick={() => setCorrectAnswer(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      correctAnswer === opt.id
                        ? 'bg-[#EDF6F0] text-[#3F7D58] border-[#3F7D58]'
                        : 'bg-white text-[#756C67] border-[#E8DED8] hover:border-[#3F7D58]'
                    }`}
                    title="Set as correct answer"
                  >
                    {correctAnswer === opt.id ? 'Correct ✓' : 'Set Correct'}
                  </button>
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(idx)}
                      className="p-1.5 text-[#756C67] hover:text-[#C94C4C]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Correct Answer & Topic */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#25211F] mb-1">
                Authoritative Correct Option
              </label>
              <select
                value={correctAnswer}
                onChange={(e) => setCorrectAnswer(e.target.value)}
                className="w-full text-sm p-2.5 rounded-xl border border-[#E8DED8] focus:border-[#C65D32] outline-none text-[#25211F] bg-white"
              >
                {options.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    Option {opt.id}: {opt.text}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#25211F] mb-1">
                Topic / Category
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Data Structures"
                className="w-full text-sm p-2.5 rounded-xl border border-[#E8DED8] focus:border-[#C65D32] outline-none text-[#25211F]"
              />
            </div>
          </div>

          {/* Difficulty */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#25211F] mb-1">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full text-sm p-2.5 rounded-xl border border-[#E8DED8] focus:border-[#C65D32] outline-none text-[#25211F] bg-white"
              >
                <option value="">None</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#25211F] mb-1">
                Explanation (Optional)
              </label>
              <input
                type="text"
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="Explanation shown in review"
                className="w-full text-sm p-2.5 rounded-xl border border-[#E8DED8] focus:border-[#C65D32] outline-none text-[#25211F]"
              />
            </div>
          </div>

          {/* Footer buttons */}
          <div className="pt-4 border-t border-[#E8DED8] flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-[#756C67] hover:bg-[#F8F5F2]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center space-x-1.5 px-5 py-2 rounded-xl bg-[#C65D32] hover:bg-[#9E4525] text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
