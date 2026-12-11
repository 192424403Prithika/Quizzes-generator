import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { 
  UploadCloud, 
  FileText, 
  Sparkles, 
  X, 
  AlertCircle, 
  CheckCircle2, 
  ArrowRight,
  HelpCircle,
  FileCheck2
} from 'lucide-react';

export const UploadPage: React.FC = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (file: File) => {
    setError(null);
    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith('.docx') && !lowerName.endsWith('.pdf')) {
      setError('Please select a valid .pdf or .docx document.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setError('Document file size must be less than 25MB.');
      return;
    }
    setSelectedFile(file);
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setError(null);
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUploadAndGenerate = async () => {
    if (!selectedFile) return;

    try {
      setUploading(true);
      setError(null);
      setUploadProgress(35);

      const timer = setInterval(() => {
        setUploadProgress((prev) => (prev < 85 ? prev + 15 : prev));
      }, 200);

      const res = await api.uploadDocument(selectedFile);
      clearInterval(timer);
      setUploadProgress(100);

      // Navigate to preview page to review extracted questions
      navigate(`/preview/${res.document.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to parse document file. Ensure questions and choices are present.');
    } finally {
      setUploading(false);
    }
  };


  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-fade-in">
      {/* Title Header */}
      <div className="text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#FDF1EB] text-[#9E4525] text-xs font-bold uppercase tracking-wider mb-3">
          <Sparkles className="w-3.5 h-3.5 text-[#C65D32]" />
          <span>Intelligent Question Parser</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#25211F]">
          Create a Quiz from Your PDF or DOCX
        </h1>
        <p className="mt-2 text-sm text-[#756C67]">
          Upload your question document and we'll turn it into an interactive quiz with instant deterministic scoring and topic analytics.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-[#FDF1F1] border border-[#C94C4C]/20 flex items-start space-x-3 text-[#C94C4C] text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-bold">Parsing Error: </span>
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-[#C94C4C] hover:opacity-70">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Upload Box */}
      <div className="bg-white rounded-3xl p-8 sm:p-10 border border-[#E8DED8] shadow-soft-sm text-center">
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx"
          onChange={handleFileChange}
          className="hidden"
          id="docx-upload-input"
        />

        {!selectedFile ? (
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-10 sm:p-14 cursor-pointer transition-all duration-200 flex flex-col items-center justify-center ${
              dragActive
                ? 'border-[#C65D32] bg-[#FDF1EB]'
                : 'border-[#E8DED8] hover:border-[#C65D32]/60 hover:bg-[#FEF8F5]'
            }`}
          >
            <div className="w-16 h-16 rounded-2xl bg-[#FDF1EB] flex items-center justify-center text-[#C65D32] mb-4 shadow-sm shadow-[#C65D32]/10 group-hover:scale-105 transition-transform">
              <UploadCloud className="w-8 h-8 stroke-[2.2]" />
            </div>

            <h3 className="text-base sm:text-lg font-bold text-[#25211F]">
              Drag & Drop your PDF or DOCX here
            </h3>
            <p className="text-xs text-[#756C67] mt-1">or click to browse from your computer</p>

            <div className="mt-4 px-3 py-1 rounded-full bg-[#F8F5F2] border border-[#E8DED8] text-[11px] font-semibold text-[#756C67]">
              Supported formats: .pdf (Text-based PDF) and .docx (Microsoft Word)
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="p-5 rounded-2xl bg-[#FFFDFB] border border-[#E8DED8] flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 rounded-xl bg-[#FDF1EB] text-[#C65D32] flex items-center justify-center flex-shrink-0">
                  <FileText className="w-6 h-6 stroke-[2.2]" />
                </div>
                <div className="text-left">
                  <h4 className="text-sm font-bold text-[#25211F]">{selectedFile.name}</h4>
                  <p className="text-xs text-[#756C67] mt-0.5">{formatFileSize(selectedFile.size)}</p>
                </div>
              </div>

              <button
                onClick={handleRemoveFile}
                disabled={uploading}
                className="p-2 rounded-xl text-[#756C67] hover:text-[#C94C4C] hover:bg-[#FDF1F1] transition-colors"
                title="Remove file"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {uploading && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-[#756C67]">
                  <span>Analyzing document structure & questions...</span>
                  <span className="text-[#C65D32]">{uploadProgress}%</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#F8F5F2] overflow-hidden border border-[#E8DED8]">
                  <div
                    className="h-full bg-[#C65D32] rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            <button
              onClick={handleUploadAndGenerate}
              disabled={uploading}
              className="w-full py-3.5 px-6 rounded-xl bg-[#C65D32] hover:bg-[#9E4525] text-white font-bold text-sm shadow-md shadow-[#C65D32]/25 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{uploading ? 'Extracting Questions & Answers...' : 'Generate Quiz'}</span>
              {!uploading && <ArrowRight className="w-4 h-4 ml-1" />}
            </button>
          </div>
        )}
      </div>

      {/* DOCX Formatting Guidelines */}
      <div className="bg-[#FEF8F5] rounded-3xl p-6 sm:p-8 border border-[#E98A61]/35 shadow-soft-sm">
        <div className="flex items-center space-x-2.5 mb-4">
          <div className="w-8 h-8 rounded-xl bg-[#C65D32] text-white flex items-center justify-center flex-shrink-0">
            <FileCheck2 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#25211F]">Supported Document Formats</h3>
            <p className="text-xs text-[#756C67]">QuizForge automatically detects and parses multiple document styles</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-white border border-[#E8DED8]">
            <span className="px-2.5 py-0.5 rounded-md bg-[#FDF1EB] text-[#9E4525] text-[10px] font-bold border border-[#E98A61]/30">
              Style 1: Inline Answers
            </span>
            <h4 className="text-sm font-bold text-[#25211F] mt-2 mb-1">
              Answer Beneath Each Question
            </h4>
            <div className="p-3 rounded-xl bg-[#FFFDFB] border border-[#E8DED8] text-[11px] font-mono text-[#756C67] space-y-1">
              <p className="font-semibold text-[#25211F]">1. What is the complexity of binary search?</p>
              <p>A. O(n)</p>
              <p>B. O(log n)</p>
              <p className="text-[#C65D32] font-bold">Answer: B</p>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-[#E8DED8]">
            <span className="px-2.5 py-0.5 rounded-md bg-[#FDF1EB] text-[#9E4525] text-[10px] font-bold border border-[#E98A61]/30">
              Style 2: Separate Answer Key
            </span>
            <h4 className="text-sm font-bold text-[#25211F] mt-2 mb-1">
              Questions Followed by Answer Section
            </h4>
            <div className="p-3 rounded-xl bg-[#FFFDFB] border border-[#E8DED8] text-[11px] font-mono text-[#756C67] space-y-1">
              <p className="font-semibold text-[#25211F]">Questions 1 - 100 ...</p>
              <p className="text-[#9E4525] font-bold">--- Answer Key ---</p>
              <p>1. B &nbsp;&nbsp; 2. A &nbsp;&nbsp; 3. D &nbsp;&nbsp; 4. C ...</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
