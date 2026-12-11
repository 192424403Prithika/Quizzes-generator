import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Sparkles, 
  BarChart3, 
  RefreshCw, 
  ShieldCheck, 
  Zap, 
  ArrowRight,
  UploadCloud,
  FileSearch,
  ClipboardList,
  TrendingUp,
  FileCheck,
  Target
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDFB]">
      {/* Hero Section */}
      <section className="relative pt-16 pb-20 md:pt-24 md:pb-28 overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-[#FDF1EB] rounded-full blur-3xl opacity-70 pointer-events-none -z-10" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Badge */}
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-[#FDF1EB] border border-[#E98A61]/30 text-[#9E4525] text-xs font-bold uppercase tracking-wider mb-6 animate-fade-in shadow-soft-sm">
            <Sparkles className="w-3.5 h-3.5 text-[#C65D32]" />
            <span>Smart PDF &amp; DOCX Assessment Platform</span>
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#25211F] max-w-4xl mx-auto leading-[1.15]">
            Turn Your Documents Into <span className="text-[#C65D32] relative inline-block">
              Smart Quizzes
              <span className="absolute bottom-1 left-0 w-full h-2 bg-[#E98A61]/25 -z-10 rounded-full" />
            </span>
          </h1>

          {/* Subheading */}
          <p className="mt-6 text-lg sm:text-xl text-[#756C67] max-w-2xl mx-auto leading-relaxed">
            Upload your PDF or DOCX, practice from your own questions, and instantly discover where you're strong — and where you need more practice.
          </p>

          {/* CTA Buttons */}
          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/upload"
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-7 py-3.5 rounded-xl bg-[#C65D32] hover:bg-[#9E4525] text-white text-base font-bold shadow-md shadow-[#C65D32]/25 hover:shadow-lg transition-all transform hover:-translate-y-0.5"
            >
              <Sparkles className="w-5 h-5" />
              <span>Create My Quiz</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
            <Link
              to="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-7 py-3.5 rounded-xl bg-white hover:bg-[#F8F5F2] text-[#25211F] text-base font-semibold border border-[#E8DED8] transition-colors shadow-soft-sm"
            >
              <span>Sign In to Dashboard</span>
            </Link>
          </div>

          {/* How It Works Visual */}
          <div className="mt-14 max-w-4xl mx-auto rounded-2xl bg-white p-6 sm:p-8 border border-[#E8DED8] shadow-soft-lg text-left">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#C65D32] mb-5">How it works</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="flex flex-col items-start space-y-2">
                <div className="w-10 h-10 rounded-xl bg-[#FDF1EB] flex items-center justify-center text-[#C65D32]">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-[#C65D32] uppercase tracking-wider">Step 1</span>
                <p className="text-xs font-bold text-[#25211F]">Upload PDF / DOCX</p>
                <p className="text-[11px] text-[#756C67] leading-relaxed">Drop your question bank — any format, inline answers or a separate key.</p>
              </div>
              <div className="flex flex-col items-start space-y-2">
                <div className="w-10 h-10 rounded-xl bg-[#FDF1EB] flex items-center justify-center text-[#C65D32]">
                  <FileSearch className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-[#C65D32] uppercase tracking-wider">Step 2</span>
                <p className="text-xs font-bold text-[#25211F]">Auto-Parse</p>
                <p className="text-[11px] text-[#756C67] leading-relaxed">Questions, options and answer keys are extracted and verified automatically.</p>
              </div>
              <div className="flex flex-col items-start space-y-2">
                <div className="w-10 h-10 rounded-xl bg-[#FDF1EB] flex items-center justify-center text-[#C65D32]">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-[#C65D32] uppercase tracking-wider">Step 3</span>
                <p className="text-xs font-bold text-[#25211F]">Take Quiz</p>
                <p className="text-[11px] text-[#756C67] leading-relaxed">Answer at your own pace. Every response is scored against the document key.</p>
              </div>
              <div className="flex flex-col items-start space-y-2">
                <div className="w-10 h-10 rounded-xl bg-[#FDF1EB] flex items-center justify-center text-[#C65D32]">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-[#C65D32] uppercase tracking-wider">Step 4</span>
                <p className="text-xs font-bold text-[#25211F]">Get Insights</p>
                <p className="text-[11px] text-[#756C67] leading-relaxed">See score, weak topics, and a personalised retake of missed questions.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-16 bg-[#FEFBF9] border-y border-[#E8DED8]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#25211F]">
              From Document to Mastery in 4 Steps
            </h2>
            <p className="mt-2 text-sm text-[#756C67]">
              No manual copy-pasting, no clumsy form builders. Upload your PDF or Word document and start learning.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-[#E8DED8] shadow-soft-sm relative">
              <span className="w-8 h-8 rounded-full bg-[#FDF1EB] text-[#C65D32] font-bold text-sm flex items-center justify-center mb-4">
                1
              </span>
              <h4 className="text-base font-bold text-[#25211F] mb-1">Upload PDF or DOCX</h4>
              <p className="text-xs text-[#756C67] leading-relaxed">
                Drag and drop your question bank. QuizForge parses questions, choices, answers, and separate answer sheets.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-[#E8DED8] shadow-soft-sm relative">
              <span className="w-8 h-8 rounded-full bg-[#FDF1EB] text-[#C65D32] font-bold text-sm flex items-center justify-center mb-4">
                2
              </span>
              <h4 className="text-base font-bold text-[#25211F] mb-1">Review & Refine</h4>
              <p className="text-xs text-[#756C67] leading-relaxed">
                Inspect detected questions and auto-classified topics. Fine-tune any options or wording before beginning.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-[#E8DED8] shadow-soft-sm relative">
              <span className="w-8 h-8 rounded-full bg-[#FDF1EB] text-[#C65D32] font-bold text-sm flex items-center justify-center mb-4">
                3
              </span>
              <h4 className="text-base font-bold text-[#25211F] mb-1">Take Interactive Quiz</h4>
              <p className="text-xs text-[#756C67] leading-relaxed">
                Enjoy a distraction-free exam environment with question progress, review flags, and a quick-jump palette.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-[#E8DED8] shadow-soft-sm relative">
              <span className="w-8 h-8 rounded-full bg-[#FDF1EB] text-[#C65D32] font-bold text-sm flex items-center justify-center mb-4">
                4
              </span>
              <h4 className="text-base font-bold text-[#25211F] mb-1">Target Weak Areas</h4>
              <p className="text-xs text-[#756C67] leading-relaxed">
                Receive exact concept breakdowns, topic rankings, and practice quizzes targeted specifically at questions you missed.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Cards Grid */}
      <section className="py-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="text-3xl font-extrabold text-[#25211F]">
            Engineered for Serious Exam Preparation
          </h2>
          <p className="mt-3 text-[#756C67] text-sm">
            Everything you need to turn raw study materials into high-retention practice sessions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Card 1 */}
          <div className="bg-white rounded-2xl p-7 border border-[#E8DED8] shadow-soft-sm hover:border-[#C65D32]/40 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-[#FDF1EB] flex items-center justify-center text-[#C65D32] mb-5">
              <FileCheck className="w-6 h-6 stroke-[2.2]" />
            </div>
            <h3 className="text-lg font-bold text-[#25211F] mb-2">Multi-Format PDF &amp; DOCX Parser</h3>
            <p className="text-sm text-[#756C67] leading-relaxed">
              Handles standard A/B/C/D formats, lowercase lists, numeric choices, and documents with separate answer key tables at the end.
            </p>
          </div>

          {/* Card 2 */}
          <div className="bg-white rounded-2xl p-7 border border-[#E8DED8] shadow-soft-sm hover:border-[#C65D32]/40 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-[#FDF1EB] flex items-center justify-center text-[#C65D32] mb-5">
              <ShieldCheck className="w-6 h-6 stroke-[2.2]" />
            </div>
            <h3 className="text-lg font-bold text-[#25211F] mb-2">Authoritative Evaluation</h3>
            <p className="text-sm text-[#756C67] leading-relaxed">
              Scoring is strictly evaluated against the original document answer key on the server. Zero hallucinations or arbitrary AI grading.
            </p>
          </div>

          {/* Card 3 */}
          <div className="bg-white rounded-2xl p-7 border border-[#E8DED8] shadow-soft-sm hover:border-[#C65D32]/40 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-[#FDF1EB] flex items-center justify-center text-[#C65D32] mb-5">
              <Target className="w-6 h-6 stroke-[2.2]" />
            </div>
            <h3 className="text-lg font-bold text-[#25211F] mb-2">Weak Area Intelligence</h3>
            <p className="text-sm text-[#756C67] leading-relaxed">
              Calculates accuracy per topic and flags sub-topics below 60%. Instantly know whether you are lagging in scheduling, memory, or normalization.
            </p>
          </div>

          {/* Card 4 */}
          <div className="bg-white rounded-2xl p-7 border border-[#E8DED8] shadow-soft-sm hover:border-[#C65D32]/40 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-[#FDF1EB] flex items-center justify-center text-[#C65D32] mb-5">
              <RefreshCw className="w-6 h-6 stroke-[2.2]" />
            </div>
            <h3 className="text-lg font-bold text-[#25211F] mb-2">Adaptive Weak Retake</h3>
            <p className="text-sm text-[#756C67] leading-relaxed">
              One click compiles an adaptive practice quiz made exclusively of questions you missed previously, reinforcing memory where needed.
            </p>
          </div>

          {/* Card 5 */}
          <div className="bg-white rounded-2xl p-7 border border-[#E8DED8] shadow-soft-sm hover:border-[#C65D32]/40 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-[#FDF1EB] flex items-center justify-center text-[#C65D32] mb-5">
              <BarChart3 className="w-6 h-6 stroke-[2.2]" />
            </div>
            <h3 className="text-lg font-bold text-[#25211F] mb-2">Performance Dashboard</h3>
            <p className="text-sm text-[#756C67] leading-relaxed">
              Track your score trends over time, compare conceptual vs problem-solving questions, and watch your accuracy climb toward 100%.
            </p>
          </div>

          {/* Card 6 */}
          <div className="bg-white rounded-2xl p-7 border border-[#E8DED8] shadow-soft-sm hover:border-[#C65D32]/40 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-[#FDF1EB] flex items-center justify-center text-[#C65D32] mb-5">
              <Zap className="w-6 h-6 stroke-[2.2]" />
            </div>
            <h3 className="text-lg font-bold text-[#25211F] mb-2">Pre-Quiz Question Editor</h3>
            <p className="text-sm text-[#756C67] leading-relaxed">
              Total control over every parsed question. Modify choices, adjust answer keys, or retag topics before generating your quiz.
            </p>
          </div>
        </div>
      </section>

      {/* Call to action footer banner */}
      <section className="py-16 bg-[#FDF1EB] border-t border-[#E8DED8]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-3xl font-extrabold text-[#25211F]">
            Ready to test your knowledge?
          </h2>
          <p className="mt-3 text-sm text-[#756C67] max-w-xl mx-auto">
            Upload your `.pdf` or `.docx` file and generate smart interactive quizzes with instant analytics in seconds.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/upload"
              className="inline-flex items-center space-x-2 px-8 py-3.5 rounded-xl bg-[#C65D32] hover:bg-[#9E4525] text-white font-bold shadow-md shadow-[#C65D32]/25 transition-all"
            >
              <span>Upload PDF / DOCX Now</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center space-x-2 px-7 py-3.5 rounded-xl bg-white hover:bg-[#FFFDFB] text-[#25211F] font-semibold border border-[#E8DED8]"
            >
              <span>Sign In to Account</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
