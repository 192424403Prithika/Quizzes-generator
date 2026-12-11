import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';

// Pages
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { UploadPage } from './pages/UploadPage';
import { PreviewPage } from './pages/PreviewPage';
import { QuizTakePage } from './pages/QuizTakePage';
import { ResultsPage } from './pages/ResultsPage';
import { ReviewPage } from './pages/ReviewPage';
import { PerformancePage } from './pages/PerformancePage';
import { HistoryPage } from './pages/HistoryPage';
import { DocumentDebugPage } from './pages/DocumentDebugPage';

const AppRoutes: React.FC = () => {
  const location = useLocation();
  // Check if currently on active quiz take page to provide distraction-free layout (hide navbar/footer)
  const isQuizTakingMode = /^\/quiz\/[a-zA-Z0-9-]+$/.test(location.pathname);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDFB] text-[#25211F]">
      {!isQuizTakingMode && <Navbar />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/preview/:documentId" element={<PreviewPage />} />
          <Route path="/debug/document/:documentId" element={<DocumentDebugPage />} />
          <Route path="/quiz/:quizId" element={<QuizTakePage />} />
          <Route path="/quiz/:quizId/results" element={<ResultsPage />} />
          <Route path="/quiz/:quizId/review" element={<ReviewPage />} />
          <Route path="/performance" element={<PerformancePage />} />
          <Route path="/history" element={<HistoryPage />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!isQuizTakingMode && <Footer />}
    </div>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
