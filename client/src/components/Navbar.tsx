import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  FileText, 
  LayoutDashboard, 
  BarChart3, 
  History, 
  Upload, 
  LogOut, 
  Sparkles, 
  Menu, 
  X,
  User as UserIcon 
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Upload PDF / DOCX', path: '/upload', icon: Upload },
    { label: 'Performance', path: '/performance', icon: BarChart3 },
    { label: 'History', path: '/history', icon: History },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFFDFB]/90 backdrop-blur-md border-b border-[#E8DED8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to={user ? "/dashboard" : "/"} className="flex items-center space-x-3 group">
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
          {user && (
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
          )}

          {/* Right Action Profile / Login */}
          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-[#FFFDFB] border border-[#E8DED8] text-xs font-medium text-[#25211F]">
                  <div className="w-2 h-2 rounded-full bg-[#3F7D58]"></div>
                  <span className="font-semibold text-[#25211F]">{user.name}</span>
                </div>
                <button
                  onClick={handleLogout}
                  title="Log out"
                  className="p-2 rounded-lg text-[#756C67] hover:text-[#C94C4C] hover:bg-[#FDF1F1] transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Link
                  to="/login"
                  className="text-sm font-semibold text-[#756C67] hover:text-[#25211F] px-3 py-2 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/upload"
                  className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-[#C65D32] hover:bg-[#9E4525] text-white text-sm font-semibold shadow-sm shadow-[#C65D32]/30 transition-all hover:shadow"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Create Quiz</span>
                </Link>
              </div>
            )}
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
          {user ? (
            <>
              <div className="px-3 py-2 border-b border-[#E8DED8] mb-2">
                <p className="text-xs text-[#756C67]">Signed in as</p>
                <p className="text-sm font-semibold text-[#25211F]">{user.name} ({user.email})</p>
              </div>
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
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#C94C4C] hover:bg-[#FDF1F1]"
              >
                <LogOut className="w-5 h-5" />
                <span>Log Out</span>
              </button>
            </>
          ) : (
            <div className="pt-2 space-y-2">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="block w-full text-center py-2 px-4 rounded-lg border border-[#E8DED8] text-sm font-semibold text-[#25211F]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="block w-full text-center py-2 px-4 rounded-lg bg-[#C65D32] text-white text-sm font-semibold"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
