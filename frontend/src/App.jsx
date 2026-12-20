import { lazy, Suspense } from 'react'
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

// Route-level code splitting to keep initial bundle lean (Monaco/Recharts load on demand)
const Problems = lazy(() => import('./pages/Problems'))
const ProblemDetail = lazy(() => import('./pages/ProblemDetail'))
const Roadmaps = lazy(() => import('./pages/Roadmaps'))
const Contests = lazy(() => import('./pages/Contests'))
const AlgorithmVisualizer = lazy(() => import('./pages/AlgorithmVisualizer'))
const InfoPage = lazy(() => import('./pages/InfoPage'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Analytics = lazy(() => import('./pages/Analytics'))
const Badges = lazy(() => import('./pages/Badges'))
const Bookmarks = lazy(() => import('./pages/Bookmarks'))
const Interview = lazy(() => import('./pages/Interview'))
const Leaderboard = lazy(() => import('./pages/Leaderboard'))
const CodingProfile = lazy(() => import('./pages/CodingProfile'))
const PublicCodingProfile = lazy(() =>
  import('./pages/CodingProfile').then((m) => ({ default: m.PublicCodingProfile }))
)
const LearningHub = lazy(() => import('./pages/LearningHub'))
const SqlPlayground = lazy(() => import('./pages/SqlPlayground'))
const PracticeLabs = lazy(() => import('./pages/PracticeLabs'))
const CareerHub = lazy(() => import('./pages/CareerHub'))
const Assessments = lazy(() => import('./pages/Assessments'))
const SystemDesignLab = lazy(() => import('./pages/SystemDesignLab'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'))
const Login = lazy(() => import('./pages/Login'))
const Signup = lazy(() => import('./pages/Signup'))

function RouteFallback() {
  return (
    <div className="min-h-screen pt-24 flex items-center justify-center bg-nq-bg text-nq-muted text-sm">
      Loading…
    </div>
  )
}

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
        <Suspense fallback={<RouteFallback />}>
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
            <Route path="/assessments" element={<Assessments />} />
            <Route path="/system-design" element={<SystemDesignLab />} />
            <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><CodingProfile /></ProtectedRoute>} />
            <Route path="/profile/public/:handle" element={<PublicCodingProfile />} />
            <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
            <Route path="/badges" element={<ProtectedRoute><Badges /></ProtectedRoute>} />
            <Route path="/bookmarks" element={<ProtectedRoute><Bookmarks /></ProtectedRoute>} />
            <Route path="/interview" element={<Interview />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
          </Routes>
        </Suspense>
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
