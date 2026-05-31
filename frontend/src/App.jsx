import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './hooks/useAuth.jsx';
import AdminPage from './pages/AdminPage';
import AptitudePage from './pages/AptitudePage';
import CodingTrackerPage from './pages/CodingTrackerPage';
import DashboardPage from './pages/DashboardPage';
import InterviewPrepPage from './pages/InterviewPrepPage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import QuestionBankPage from './pages/QuestionBankPage';
import RegisterPage from './pages/RegisterPage';
import ResumeAnalyzerPage from './pages/ResumeAnalyzerPage';

function HomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? '/dashboard' : '/login'} replace />;
}

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/aptitude" element={<ProtectedRoute><AptitudePage /></ProtectedRoute>} />
        <Route path="/coding" element={<ProtectedRoute><CodingTrackerPage /></ProtectedRoute>} />
        <Route path="/resume" element={<ProtectedRoute><ResumeAnalyzerPage /></ProtectedRoute>} />
        <Route path="/interview" element={<ProtectedRoute><InterviewPrepPage /></ProtectedRoute>} />
        <Route path="/question-bank" element={<ProtectedRoute><QuestionBankPage /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute adminOnly><AdminPage /></ProtectedRoute>} />
      </Routes>
    </>
  );
}
