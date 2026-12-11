import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FileText, Lock, Mail, User as UserIcon, AlertCircle } from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      setLoading(true);
      await register(name, email, password);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#FFFDFB]">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center space-x-2 group">
            <div className="w-11 h-11 rounded-xl bg-[#C65D32] flex items-center justify-center text-white shadow-md shadow-[#C65D32]/20">
              <FileText className="w-6 h-6 stroke-[2.2]" />
            </div>
            <span className="text-2xl font-extrabold tracking-tight text-[#25211F]">
              QuizForge <span className="text-[#C65D32]">AI</span>
            </span>
          </Link>
          <h2 className="text-xl font-bold text-[#25211F] mt-4">Create your account</h2>
          <p className="text-xs text-[#756C67] mt-1">Start generating interactive quizzes and tracking weak areas</p>
        </div>

        <div className="bg-white rounded-2xl p-7 border border-[#E8DED8] shadow-soft-sm">
          {error && (
            <div className="mb-5 p-3 rounded-xl bg-[#FDF1F1] border border-[#C94C4C]/20 flex items-center space-x-2 text-[#C94C4C] text-xs font-medium">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#25211F] mb-1.5">Full Name</label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-[#756C67] absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  placeholder="Jane Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-sm pl-9 pr-3 py-2.5 rounded-xl border border-[#E8DED8] focus:border-[#C65D32] focus:ring-2 focus:ring-[#C65D32]/20 outline-none text-[#25211F]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#25211F] mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#756C67] absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  placeholder="jane@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-sm pl-9 pr-3 py-2.5 rounded-xl border border-[#E8DED8] focus:border-[#C65D32] focus:ring-2 focus:ring-[#C65D32]/20 outline-none text-[#25211F]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#25211F] mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#756C67] absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full text-sm pl-9 pr-3 py-2.5 rounded-xl border border-[#E8DED8] focus:border-[#C65D32] focus:ring-2 focus:ring-[#C65D32]/20 outline-none text-[#25211F]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#C65D32] hover:bg-[#9E4525] text-white text-sm font-bold shadow-sm shadow-[#C65D32]/30 transition-colors disabled:opacity-50 mt-2"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#E8DED8] text-center">
            <p className="text-xs text-[#756C67]">
              Already have an account?{' '}
              <Link to="/login" className="font-bold text-[#C65D32] hover:text-[#9E4525]">
                Sign in instead
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
