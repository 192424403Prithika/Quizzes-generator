import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api, QuestionItem, AnalysisSummary } from '../services/api';
import { EditQuestionModal } from '../components/EditQuestionModal';
import {
  FileCheck,
  HelpCircle,
  Tag,
  Clock,
  Play,
  Edit3,
  AlertTriangle,
  CheckCircle2,
  ArrowLeft,
  RefreshCw,
  Sliders,
  Table,
  FileText,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';

export const PreviewPage: React.FC = () => {
  const { documentId } = useParams<{ documentId: string }>();
  const navigate = useNavigate();

  const [doc, setDoc] = useState<any>(null);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [analysisSummary, setAnalysisSummary] = useState<AnalysisSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [reparsing, setReparsing] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<QuestionItem | null>(null);
  const [startingQuiz, setStartingQuiz] = useState(false);
  const [quizTitle, setQuizTitle] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'needs_review'>('all');
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (documentId) {
      loadDocument(documentId);
    }
  }, [documentId]);

  const loadDocument = async (id: string) => {
    try {
      setLoading(true);
      const res = await api.getDocument(id);
      setDoc(res.document);
      setQuestions(res.questions);
      if (res.analysisSummary) {
        setAnalysisSummary(res.analysisSummary);
      }
      setQuizTitle(
        res.document.original_name
          ? res.document.original_name.replace(/\.(pdf|docx)$/i, '') + ' Quiz'
          : 'Interactive Assessment'
      );
    } catch (err) {
      console.error('Failed to load document:', err);
      navigate('/upload');
    } finally {
      setLoading(false);
    }
  };

  const handleReparse = async () => {
    if (!documentId) return;
    setReparsing(true);
    setNotification(null);
    try {
      const res = await api.reparseDocument(documentId);
      setDoc(res.document);
      setQuestions(res.questions);
      if (res.analysisSummary) {
        setAnalysisSummary(res.analysisSummary);
      }
      setNotification({
        type: 'success',
        message: `Successfully re-parsed document! Found ${res.questions.length} questions.`,
      });
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err.message || 'Failed to re-parse original document.',
      });
    } finally {
      setReparsing(false);
    }
  };

  const handleSaveQuestion = async (updated: Partial<QuestionItem>) => {
    if (!editingQuestion || !documentId) return;
    try {
      const res = await api.updateQuestion(documentId, editingQuestion.id, updated);
      setQuestions((prev) =>
        prev.map((q) => (q.id === editingQuestion.id ? { ...q, ...res.question } : q))
      );
      setNotification({ type: 'success', message: 'Question successfully updated.' });
    } catch (err: any) {
      alert(err.message || 'Failed to update question');
    }
  };

  const handleStartQuiz = async () => {
    if (!documentId) return;
    try {
      setStartingQuiz(true);
      const res = await api.createQuiz(documentId, quizTitle);
      navigate(`/quiz/${res.quizId}`);
    } catch (err: any) {
      alert(err.message || 'Failed to create quiz.');
      setStartingQuiz(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 text-center">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-[#E8DED8]/40 rounded-xl w-72 mx-auto" />
          <div className="h-4 bg-[#E8DED8]/30 rounded-lg w-48 mx-auto" />
          <div className="h-64 bg-white border border-[#E8DED8] rounded-2xl mt-8" />
        </div>
      </div>
    );
  }

  // Calculate statistics
  const distinctTopics = Array.from(new Set(questions.map((q) => (q.topic || '').trim()).filter(Boolean)));
  const estimatedMinutes = Math.max(5, Math.round(questions.length * 1.5));
  const needsReviewCount = questions.filter(
    (q) => q.answer_status === 'needs_review' || q.confidence === 'needs_review'
  ).length;
  const verifiedCount = questions.filter((q) => q.answer_status === 'verified').length;

  const displayedQuestions = questions.filter((q) => {
    if (activeFilter === 'needs_review') {
      return q.answer_status === 'needs_review' || q.confidence === 'needs_review';
    }
    return true;
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-in">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/upload')}
          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-[#756C67] hover:text-[#C65D32] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Upload</span>
        </button>

        <div className="flex items-center gap-3">
          <Link
            to={`/debug/document/${documentId}`}
            className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-600 hover:text-rust-600 bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-2xs transition-colors"
          >
            <Sliders className="w-3.5 h-3.5 text-rust-600" />
            <span>Developer Diagnostics</span>
          </Link>

          <button
            onClick={handleReparse}
            disabled={reparsing}
            className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-700 hover:text-rust-600 bg-white border border-slate-200 hover:border-rust-400 px-3 py-1.5 rounded-lg shadow-2xs transition-all disabled:opacity-50"
            title="Re-run parser against original document"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${reparsing ? 'animate-spin text-rust-600' : ''}`} />
            <span>{reparsing ? 'Re-parsing...' : 'Re-parse Document'}</span>
          </button>
        </div>
      </div>

      {notification && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between text-xs font-medium border ${
            notification.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-red-50 text-red-800 border-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600" />
            )}
            <span>{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)} className="text-slate-400 hover:text-slate-600 font-bold">
            ✕
          </button>
        </div>
      )}

      {/* Header Info Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E8DED8] shadow-soft-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 flex-1">
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#FDF1EB] text-[#9E4525] text-xs font-bold border border-[#E98A61]/30">
              {doc?.original_name?.toLowerCase().endsWith('.pdf') ? 'PDF Parsed' : 'DOCX Parsed'}
            </span>
            <span className="text-xs text-[#756C67] truncate max-w-sm">{doc?.original_name}</span>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="text"
              value={quizTitle}
              onChange={(e) => setQuizTitle(e.target.value)}
              className="text-2xl sm:text-3xl font-extrabold text-[#25211F] bg-transparent border-b border-dashed border-[#E8DED8] focus:border-[#C65D32] outline-none w-full"
              title="Click to edit quiz title"
            />
          </div>

          {/* Stats Bar */}
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#756C67] pt-2">
            <div className="flex items-center space-x-1.5">
              <HelpCircle className="w-4 h-4 text-[#C65D32]" />
              <span className="text-[#25211F] font-bold">{questions.length}</span>
              <span>Questions</span>
            </div>
            {distinctTopics.length > 0 && (
              <>
                <span>•</span>
                <div className="flex items-center space-x-1.5">
                  <Tag className="w-4 h-4 text-[#C65D32]" />
                  <span className="text-[#25211F] font-bold">{distinctTopics.length}</span>
                  <span>Topics</span>
                </div>
              </>
            )}
            <span>•</span>
            <div className="flex items-center space-x-1.5">
              <Clock className="w-4 h-4 text-[#C65D32]" />
              <span className="text-[#25211F] font-bold">~{estimatedMinutes}</span>
              <span>Minutes</span>
            </div>
          </div>
        </div>

        {/* Action button */}
        <div className="w-full md:w-auto">
          <button
            onClick={handleStartQuiz}
            disabled={startingQuiz || questions.length === 0}
            className="w-full md:w-auto inline-flex items-center justify-center space-x-2 px-8 py-3.5 rounded-xl bg-[#C65D32] hover:bg-[#9E4525] text-white font-bold text-sm shadow-md shadow-[#C65D32]/25 hover:shadow-lg transition-all disabled:opacity-50"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>{startingQuiz ? 'Generating Quiz...' : 'Generate Quiz'}</span>
          </button>
        </div>
      </div>

      {/* STEP 11: PARSER VALIDATION SCREEN */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-soft-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900 tracking-tight uppercase">
              Document Analysis & Verification
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Source: Authoritative document structure
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
              Questions Parsed
            </div>
            <div className="text-xl font-bold text-slate-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{questions.length}</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">✓ Full blocks extracted</div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
              Answer Keys Found
            </div>
            <div className="text-xl font-bold text-slate-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{analysisSummary?.totalAnswerKeysFound ?? questions.length}</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">✓ Tables / keys / inline</div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
              Valid Options
            </div>
            <div className="text-xl font-bold text-slate-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{analysisSummary?.validOptionsCount ?? questions.length}</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">✓ Minimum 2 options</div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
              Matching Answers
            </div>
            <div className="text-xl font-bold text-emerald-600 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{verifiedCount}</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">✓ Canonical ID matched</div>
          </div>
        </div>

        {/* Status Callout */}
        {needsReviewCount === 0 ? (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs text-emerald-800">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span className="font-semibold">
                ✓ All {questions.length} questions successfully validated against the document answer key.
              </span>
            </div>
            <span className="text-[11px] font-medium bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
              0 Require Review
            </span>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs text-amber-800">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span className="font-semibold">
                ⚠ {needsReviewCount} question{needsReviewCount > 1 ? 's' : ''} need review: ambiguous or missing choices.
              </span>
            </div>
            <button
              onClick={() => setActiveFilter(activeFilter === 'needs_review' ? 'all' : 'needs_review')}
              className="font-bold text-amber-900 bg-amber-200/70 hover:bg-amber-200 px-2.5 py-1 rounded transition-colors"
            >
              {activeFilter === 'needs_review' ? 'Show All Questions' : `Review ${needsReviewCount} Questions`}
            </button>
          </div>
        )}
      </div>

      {/* Questions Preview List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-[#25211F]">
              Extracted Questions ({displayedQuestions.length})
            </h2>
            {needsReviewCount > 0 && (
              <div className="flex items-center gap-1 text-xs">
                <button
                  onClick={() => setActiveFilter('all')}
                  className={`px-2 py-0.5 rounded font-medium ${
                    activeFilter === 'all'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All ({questions.length})
                </button>
                <button
                  onClick={() => setActiveFilter('needs_review')}
                  className={`px-2 py-0.5 rounded font-medium ${
                    activeFilter === 'needs_review'
                      ? 'bg-amber-600 text-white'
                      : 'text-amber-700 bg-amber-100 hover:bg-amber-200'
                  }`}
                >
                  Needs Review ({needsReviewCount})
                </button>
              </div>
            )}
          </div>

          <span className="text-xs text-[#756C67]">
            Authoritative Key • Single Source of Truth
          </span>
        </div>

        <div className="space-y-3">
          {displayedQuestions.map((q) => {
            const isVerified = q.answer_status === 'verified';
            const answerSourceLabel = {
              inline: 'Inline after question',
              answer_key: 'Answer Key at end',
              table: 'Table Answer Key',
              sequential_answer_key: 'Sequential Letter Key',
              full_text_match: 'Full Text Match',
              manual: 'Manual Key',
            }[q.answer_source || 'inline'] || q.answer_source;

            return (
              <div
                key={q.id || q.question_number}
                className={`bg-white rounded-2xl p-6 border transition-all shadow-soft-sm ${
                  !isVerified
                    ? 'border-amber-300 bg-amber-50/15'
                    : 'border-[#E8DED8] hover:border-[#C65D32]/40'
                }`}
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-[#FDF1EB] text-[#C65D32] font-bold text-xs flex items-center justify-center">
                      {q.question_number}
                    </span>
                    {q.topic && (
                      <span className="px-2.5 py-0.5 rounded-md bg-[#F8F5F2] text-xs font-semibold text-[#25211F]">
                        {q.topic}
                      </span>
                    )}
                    {q.difficulty && (
                      <span className="text-[11px] font-medium text-[#756C67]">
                        • {q.difficulty}
                      </span>
                    )}
                    <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {q.question_type || 'single_choice'}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    {/* Source & Confidence Badge */}
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded-full border flex items-center gap-1 ${
                        isVerified
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {isVerified ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{answerSourceLabel}</span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-3 h-3" />
                          <span>Needs Review</span>
                        </>
                      )}
                    </span>

                    <button
                      onClick={() => setEditingQuestion(q)}
                      className="inline-flex items-center space-x-1 px-3 py-1 rounded-lg border border-[#E8DED8] hover:border-[#C65D32] text-xs font-semibold text-[#756C67] hover:text-[#C65D32] transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>

                <h3 className="text-sm sm:text-base font-semibold text-[#25211F] mb-3">
                  {q.question_text}
                </h3>

                {/* Options Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt) => {
                    const correctArr = Array.isArray(q.correct_answer)
                      ? q.correct_answer
                      : q.correct_answer ? [String(q.correct_answer)] : [];

                    const isCorrect = correctArr.includes(opt.id);

                    return (
                      <div
                        key={opt.id}
                        className={`p-2.5 rounded-xl border text-xs font-medium flex items-center justify-between ${
                          isCorrect
                            ? 'border-[#3F7D58]/40 bg-[#EDF6F0] text-[#3F7D58] font-semibold'
                            : 'border-[#E8DED8] bg-[#FFFDFB] text-[#756C67]'
                        }`}
                      >
                        <div className="flex items-center space-x-2">
                          <span className="font-bold">{opt.id}.</span>
                          <span>{opt.text}</span>
                        </div>
                        {isCorrect && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-[#3F7D58] text-white font-bold ml-2">
                            Key: {opt.id}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {q.explanation && (
                  <div className="mt-3 pt-3 border-t border-[#E8DED8]/60 text-xs text-[#756C67]">
                    <span className="font-bold text-[#25211F]">Explanation: </span>
                    {q.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Edit Modal */}
      {editingQuestion && (
        <EditQuestionModal
          question={editingQuestion}
          isOpen={!!editingQuestion}
          onClose={() => setEditingQuestion(null)}
          onSave={handleSaveQuestion}
        />
      )}
    </div>
  );
};
