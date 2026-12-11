import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api, QuestionItem, AnalysisSummary } from '../services/api';
import {
  FileText,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Eye,
  Sliders,
  Play,
  Table,
  Layers,
  Search,
  ExternalLink,
} from 'lucide-react';

export const DocumentDebugPage: React.FC = () => {
  const { documentId } = useParams<{ documentId: string }>();
  const navigate = useNavigate();

  const [document, setDocument] = useState<any>(null);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [parserSummary, setParserSummary] = useState<AnalysisSummary | null>(null);
  const [intermediateBlocks, setIntermediateBlocks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [reparsing, setReparsing] = useState(false);
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'verified' | 'needs_review'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showBlocks, setShowBlocks] = useState(false);

  useEffect(() => {
    if (documentId) {
      loadDebugData();
    }
  }, [documentId]);

  const loadDebugData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getDocumentDebug(documentId!);
      setDocument(res.document);
      setQuestions(res.questions);
      setIntermediateBlocks(res.intermediateBlocks || []);
      setParserSummary(res.parserSummary || null);
    } catch (err: any) {
      setError(err.message || 'Failed to load document debug diagnostics.');
    } finally {
      setLoading(false);
    }
  };

  const handleReparse = async () => {
    if (!documentId) return;
    setReparsing(true);
    setError('');
    try {
      const res = await api.reparseDocument(documentId);
      setDocument(res.document);
      setQuestions(res.questions);
      if (res.analysisSummary) {
        setParserSummary(res.analysisSummary);
      }
      await loadDebugData();
    } catch (err: any) {
      setError(err.message || 'Failed to re-parse document.');
    } finally {
      setReparsing(false);
    }
  };

  const filteredQuestions = questions.filter((q) => {
    if (activeFilter === 'verified' && q.answer_status !== 'verified') return false;
    if (activeFilter === 'needs_review' && q.answer_status !== 'needs_review' && q.confidence !== 'needs_review') return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        q.question_text.toLowerCase().includes(query) ||
        String(q.question_number).includes(query) ||
        (q.options || []).some(opt => opt.text.toLowerCase().includes(query))
      );
    }
    return true;
  });

  const verifiedCount = questions.filter(q => q.answer_status === 'verified').length;
  const needsReviewCount = questions.filter(q => q.answer_status === 'needs_review' || q.confidence === 'needs_review').length;

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-rust-500 border-t-transparent mb-4" />
        <h2 className="text-xl font-semibold text-slate-800">Analyzing Document Structure...</h2>
        <p className="text-slate-500 mt-1">Extracting paragraphs, runs, tables, and authoritative answer keys.</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-1">
            <Link to={`/preview/${documentId}`} className="hover:text-rust-600 flex items-center gap-1">
              <ArrowLeft className="w-4 h-4" /> Back to Preview
            </Link>
            <span>•</span>
            <span className="font-mono text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
              DEVELOPER DIAGNOSTICS
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 flex items-center gap-3">
            <FileText className="w-7 h-7 text-rust-600" />
            Document Parser Diagnostic Studio
          </h1>
          <p className="text-slate-600 text-sm mt-1">
            Authoritative extraction inspection for: <span className="font-semibold text-slate-800">{document?.original_name || document?.filename}</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleReparse}
            disabled={reparsing}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 hover:border-rust-400 text-slate-700 hover:text-rust-600 rounded-lg shadow-sm font-medium text-sm transition-all disabled:opacity-50"
            title="Re-run the complete parser against the original document on disk"
          >
            <RefreshCw className={`w-4 h-4 ${reparsing ? 'animate-spin text-rust-600' : ''}`} />
            {reparsing ? 'Re-parsing Document...' : 'Re-parse Document'}
          </button>

          <button
            onClick={() => navigate(`/preview/${documentId}`)}
            className="flex items-center gap-2 px-4 py-2 bg-rust-600 hover:bg-rust-700 text-white rounded-lg shadow-sm font-medium text-sm transition-all"
          >
            <Play className="w-4 h-4 fill-white" />
            Proceed to Quiz Preview
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Parser Analysis Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Total Questions</div>
          <div className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            {questions.length}
            <span className="text-xs font-normal text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              ✓ Detected
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">Structured question blocks</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Authoritative Keys</div>
          <div className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            {parserSummary?.totalAnswerKeysFound ?? questions.length}
            <span className="text-xs font-normal text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              ✓ Found
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">From inline / tables / keys</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Successfully Matched</div>
          <div className="text-2xl font-bold text-emerald-600 flex items-center gap-2">
            {verifiedCount}
            <span className="text-xs font-normal text-slate-500">
              ({questions.length > 0 ? Math.round((verifiedCount / questions.length) * 100) : 0}%)
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">High confidence option match</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Requires Review</div>
          <div className={`text-2xl font-bold flex items-center gap-2 ${needsReviewCount > 0 ? 'text-amber-600' : 'text-slate-400'}`}>
            {needsReviewCount}
            {needsReviewCount > 0 && (
              <span className="text-xs font-normal text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                ⚠ Review
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1">Ambiguous or missing answers</p>
        </div>
      </div>

      {/* Intermediate Blocks Toggle */}
      <div className="mb-6 bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Layers className="w-5 h-5 text-slate-600" />
          <div>
            <h4 className="text-sm font-semibold text-slate-800">Intermediate Document Representation</h4>
            <p className="text-xs text-slate-500">
              Extracted {intermediateBlocks.length} top-level blocks (
              {intermediateBlocks.filter(b => b.type === 'table').length} tables,{' '}
              {intermediateBlocks.filter(b => b.type === 'paragraph').length} paragraphs)
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowBlocks(!showBlocks)}
          className="text-xs font-medium text-rust-600 hover:text-rust-700 bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-2xs transition-colors self-start md:self-auto"
        >
          {showBlocks ? 'Hide Raw Blocks' : 'Inspect Raw Intermediate Blocks'}
        </button>
      </div>

      {showBlocks && (
        <div className="mb-8 p-4 bg-slate-900 text-slate-100 rounded-xl max-h-96 overflow-y-auto font-mono text-xs">
          <div className="font-bold text-slate-400 mb-2">// Raw Intermediate Blocks in Sequential Document Order</div>
          {intermediateBlocks.map((blk, idx) => (
            <div key={idx} className="mb-3 border-b border-slate-800 pb-2">
              <span className="text-amber-400">[{blk.type.toUpperCase()}]</span>{' '}
              {blk.type === 'table' ? (
                <div>
                  <span className="text-emerald-400">Table with {blk.rows?.length || 0} rows:</span>
                  <div className="pl-4 mt-1 text-slate-300">
                    {blk.rows?.slice(0, 3).map((r: string[], rIdx: number) => (
                      <div key={rIdx}>Row {rIdx}: [{r.join(' | ')}]</div>
                    ))}
                    {(blk.rows?.length || 0) > 3 && <div className="text-slate-500">... ({blk.rows.length - 3} more rows)</div>}
                  </div>
                </div>
              ) : (
                <span className="text-slate-200">{blk.text?.slice(0, 150)}{blk.text?.length > 150 ? '...' : ''}</span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
              activeFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            All Questions ({questions.length})
          </button>
          <button
            onClick={() => setActiveFilter('verified')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
              activeFilter === 'verified'
                ? 'bg-emerald-600 text-white'
                : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
            }`}
          >
            ✓ Verified ({verifiedCount})
          </button>
          <button
            onClick={() => setActiveFilter('needs_review')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
              activeFilter === 'needs_review'
                ? 'bg-amber-600 text-white'
                : 'text-amber-700 bg-amber-50 hover:bg-amber-100'
            }`}
          >
            ⚠ Needs Review ({needsReviewCount})
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search questions or options..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="text-xs pl-9 pr-4 py-2 border border-slate-300 rounded-lg w-full sm:w-64 focus:outline-hidden focus:ring-2 focus:ring-rust-500 focus:border-rust-500"
          />
        </div>
      </div>

      {/* Question Cards in Diagnostic View */}
      <div className="space-y-4">
        {filteredQuestions.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
            <p className="text-slate-500 text-sm">No questions match the current filter.</p>
          </div>
        ) : (
          filteredQuestions.map((q) => {
            const isVerified = q.answer_status === 'verified';
            const answerSourceLabel = {
              inline: 'Inline after question',
              answer_key: 'Answer Key at end of document',
              table: 'Table-based Answer Key',
              sequential_answer_key: 'Sequential Letter List',
              full_text_match: 'Full text match against options',
              manual: 'Manually verified',
            }[q.answer_source || 'inline'] || q.answer_source;

            return (
              <div
                key={q.id || q.question_number}
                className={`bg-white rounded-xl border p-5 shadow-2xs transition-all ${
                  isVerified
                    ? 'border-slate-200 hover:border-slate-300'
                    : 'border-amber-300 bg-amber-50/20'
                }`}
              >
                {/* Question Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-slate-900 text-white">
                      QUESTION #{q.question_number}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      Type: <span className="font-mono text-slate-700">{q.question_type || 'single_choice'}</span>
                    </span>
                    {q.topic && (
                      <>
                        <span className="text-xs text-slate-400">•</span>
                        <span className="text-xs text-slate-500">
                          Topic: <span className="text-slate-700">{q.topic}</span>
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-medium border flex items-center gap-1 ${
                        isVerified
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {isVerified ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> High Confidence ✓
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-3.5 h-3.5" /> Needs Review ⚠
                        </>
                      )}
                    </span>
                  </div>
                </div>

                {/* Question Text */}
                <div className="mb-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">QUESTION:</div>
                  <p className="text-slate-900 text-sm font-medium leading-relaxed">{q.question_text}</p>
                </div>

                {/* Options List */}
                <div className="mb-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">OPTIONS:</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(q.options || []).map((opt) => {
                      const isCorrect = (q.correct_answer || []).includes(opt.id);
                      return (
                        <div
                          key={opt.id}
                          className={`p-2.5 rounded-lg border text-xs flex items-start gap-2.5 ${
                            isCorrect
                              ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950 font-medium'
                              : 'bg-slate-50/50 border-slate-200 text-slate-700'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded flex items-center justify-center font-bold text-[11px] flex-shrink-0 ${
                              isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {opt.id}
                          </span>
                          <span className="flex-1 break-words">{opt.text}</span>
                          {isCorrect && (
                            <span className="text-[10px] font-bold text-emerald-700 uppercase bg-emerald-100 px-1.5 py-0.5 rounded">
                              CORRECT
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Diagnostic Details Grid */}
                <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 font-medium">EXTRACTED ANSWER:</span>
                    <div className="mt-0.5 font-bold text-slate-900 flex items-center gap-1.5">
                      <span className="px-2 py-0.5 bg-emerald-600 text-white rounded font-mono text-xs">
                        {(q.correct_answer || []).join(', ') || 'NONE'}
                      </span>
                      {q.raw_correct_answer && q.raw_correct_answer !== q.correct_answer?.[0] && (
                        <span className="text-slate-400 font-normal text-[11px] truncate max-w-[140px]" title={q.raw_correct_answer}>
                          (raw: {q.raw_correct_answer})
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="text-slate-500 font-medium">ANSWER SOURCE:</span>
                    <div className="mt-0.5 font-semibold text-slate-800 flex items-center gap-1">
                      {q.answer_source === 'table' && <Table className="w-3.5 h-3.5 text-rust-600" />}
                      {q.answer_source === 'answer_key' && <FileText className="w-3.5 h-3.5 text-rust-600" />}
                      {answerSourceLabel}
                    </div>
                  </div>

                  <div>
                    <span className="text-slate-500 font-medium">ANSWER CONFIDENCE:</span>
                    <div className="mt-0.5 font-semibold text-slate-800">
                      {isVerified ? (
                        <span className="text-emerald-600">High ✓ (Authoritative Key)</span>
                      ) : (
                        <span className="text-amber-600">Needs Review (Manual Check)</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
