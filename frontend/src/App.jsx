import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { WorkspaceProvider } from './context/WorkspaceContext'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import AIChatbot from './components/AIChatbot'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import Problems from './pages/Problems'
import ProblemDetail from './pages/ProblemDetail'
import Roadmaps from './pages/Roadmaps'
import Contests from './pages/Contests'
import AlgorithmVisualizer from './pages/AlgorithmVisualizer'
import InfoPage from './pages/InfoPage'
import Dashboard from './pages/Dashboard'
import Analytics from './pages/Analytics'
import Badges from './pages/Badges'
import Bookmarks from './pages/Bookmarks'
import Interview from './pages/Interview'
import Leaderboard from './pages/Leaderboard'
import CodingProfile, { PublicCodingProfile } from './pages/CodingProfile'
import LearningHub from './pages/LearningHub'
import SqlPlayground from './pages/SqlPlayground'
import PracticeLabs from './pages/PracticeLabs'
import CareerHub from './pages/CareerHub'
import Login from './pages/Login'
import Signup from './pages/Signup'

function AppContent() {
  const { pathname } = useLocation()
  const isAuthPage = pathname === '/login' || pathname === '/signup'
  const isWorkspacePage = pathname === '/interview' || pathname.startsWith('/problems/')

  return (
    <>
      {!isAuthPage && (
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
      )}
      {!isAuthPage && <Navbar />}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#111923',
            color: '#F8FAFC',
            border: '1px solid #263342',
            borderRadius: '10px',
            fontSize: '13px',
          },
          success: { iconTheme: { primary: '#34d399', secondary: '#111923' } },
          error: { iconTheme: { primary: '#f87171', secondary: '#111923' } },
        }}
      />
      <main id="main-content" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/problems" element={<Problems />} />
          <Route path="/problems/:id" element={<ProblemDetail />} />
          <Route path="/roadmaps" element={<Roadmaps />} />
          <Route path="/visualize" element={<AlgorithmVisualizer />} />
          <Route path="/contests" element={<Contests />} />
          <Route path="/about" element={<InfoPage page="about" />} />
          <Route path="/contact" element={<InfoPage page="contact" />} />
          <Route path="/privacy" element={<InfoPage page="privacy" />} />
          <Route path="/terms" element={<InfoPage page="terms" />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/learning" element={<ProtectedRoute><LearningHub /></ProtectedRoute>} />
          <Route path="/sql" element={<SqlPlayground />} />
          <Route path="/labs" element={<PracticeLabs />} />
          <Route path="/career" element={<CareerHub />} />
          <Route path="/profile" element={<ProtectedRoute><CodingProfile /></ProtectedRoute>} />
          <Route path="/profile/public/:handle" element={<PublicCodingProfile />} />
          <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
          <Route path="/badges" element={<ProtectedRoute><Badges /></ProtectedRoute>} />
          <Route path="/bookmarks" element={<ProtectedRoute><Bookmarks /></ProtectedRoute>} />
          <Route path="/interview" element={<Interview />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
        </Routes>
      </main>
      {!isAuthPage && !isWorkspacePage && <Footer />}
      {!isAuthPage && <AIChatbot />}
    </>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <WorkspaceProvider>
          <BrowserRouter>
            <AppContent />
          </BrowserRouter>
        </WorkspaceProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
