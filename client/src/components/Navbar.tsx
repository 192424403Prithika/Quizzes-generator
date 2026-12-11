import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  FileText,
  LayoutDashboard,
  Upload,
  BarChart3,
  History,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Upload PDF / DOCX', path: '/upload', icon: Upload },
    { label: 'Performance', path: '/performance', icon: BarChart3 },
    { label: 'History', path: '/history', icon: History },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FFFDFB]/90 backdrop-blur-md border-b border-[#E8DED8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C65D32] to-[#9E4525] flex items-center justify-center shadow-sm shadow-[#C65D32]/20 group-hover:scale-105 transition-transform duration-200">
              <FileText className="w-5 h-5 text-white stroke-[2.2]" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-bold tracking-tight text-[#25211F] font-heading flex items-center gap-1.5">
                QuizForge <span className="text-xs px-2 py-0.5 rounded-full bg-[#FDF1EB] text-[#9E4525] font-semibold border border-[#E98A61]/30">AI</span>
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center space-x-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#FDF1EB] text-[#9E4525] font-semibold'
                      : 'text-[#756C67] hover:text-[#25211F] hover:bg-[#F8F5F2]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#C65D32]' : 'text-[#756C67]'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Action */}
          <div className="hidden md:flex items-center space-x-4">
            <Link
              to="/upload"
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-[#C65D32] hover:bg-[#9E4525] text-white text-sm font-semibold shadow-sm shadow-[#C65D32]/30 transition-all hover:shadow"
            >
              <Sparkles className="w-4 h-4" />
              <span>Create Quiz</span>
            </Link>
          </div>

          {/* Mobile menu button */}
          <div className="flex md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-md text-[#756C67] hover:text-[#25211F] hover:bg-[#F8F5F2]"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-[#E8DED8] bg-white px-4 pt-2 pb-4 space-y-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive
                    ? 'bg-[#FDF1EB] text-[#9E4525] font-semibold'
                    : 'text-[#756C67] hover:bg-[#F8F5F2]'
                }`}
              >
                <Icon className="w-5 h-5 text-[#C65D32]" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
};
