import React from 'react';
import { FileText, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#FFFFFF] border-t border-[#E8DED8] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <div className="w-7 h-7 rounded-lg bg-[#C65D32] flex items-center justify-center text-white">
              <FileText className="w-4 h-4" />
            </div>
            <span className="font-bold text-sm tracking-tight text-[#25211F]">QuizForge AI</span>
            <span className="text-xs text-[#756C67]">— Intelligent PDF &amp; DOCX Assessment &amp; Weak Area Analytics</span>
          </div>

          <div className="flex items-center space-x-6 text-xs text-[#756C67]">
            <Link to="/upload" className="hover:text-[#C65D32] transition-colors">Upload PDF / DOCX</Link>
            <Link to="/dashboard" className="hover:text-[#C65D32] transition-colors">Dashboard</Link>
            <Link to="/performance" className="hover:text-[#C65D32] transition-colors">Performance</Link>
            <span className="text-[#E8DED8]">|</span>
            <span className="inline-flex items-center gap-1">
              Built with precision for mastery
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
