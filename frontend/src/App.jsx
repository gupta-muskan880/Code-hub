import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import Navbar from './components/Navbar'
import AIChatbot from './components/AIChatbot'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import Problems from './pages/Problems'
import ProblemDetail from './pages/ProblemDetail'
import Dashboard from './pages/Dashboard'
import Analytics from './pages/Analytics'
import Badges from './pages/Badges'
import Bookmarks from './pages/Bookmarks'
import Interview from './pages/Interview'
import Revision from './pages/Revision'
import Login from './pages/Login'
import Signup from './pages/Signup'
import UniversalProfile from './pages/UniversalProfile'
import PublicProfile from './pages/PublicProfile'
import Roadmap from './pages/Roadmap'
import Contests from './pages/Contests'
import ContestDetail from './pages/ContestDetail'
import ContestLeaderboard from './pages/ContestLeaderboard'

// Simple Coming Soon page
function ComingSoon({ title, desc }) {
  return (
    <div className="pt-14 min-h-screen flex items-center justify-center" style={{ backgroundColor: '#090D14' }}>
      <div className="text-center px-6">
        <div className="w-16 h-16 rounded-2xl bg-nx-cyan/10 border border-nx-cyan/20 flex items-center justify-center mx-auto mb-4">
          <span className="text-2xl">🚧</span>
        </div>
        <h1 className="font-display font-bold text-2xl text-nx-text mb-2">{title}</h1>
        <p className="text-nx-muted text-sm max-w-sm">{desc}</p>
        <a href="/" className="inline-flex mt-6 text-sm text-nx-cyan border border-nx-cyan/30 px-5 py-2 rounded-xl hover:bg-nx-cyan/10 transition-colors">← Go Home</a>
      </div>
    </div>
  )
}

function AppContent() {
  const { pathname } = useLocation()
  const hideNavbar = pathname === '/login' || pathname === '/signup'

  return (
    <>
      {!hideNavbar && <Navbar />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/problems" element={<Problems />} />
        <Route path="/problems/:id" element={<ProblemDetail />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
        <Route path="/badges" element={<ProtectedRoute><Badges /></ProtectedRoute>} />
        <Route path="/bookmarks" element={<ProtectedRoute><Bookmarks /></ProtectedRoute>} />
        <Route path="/interview" element={<Interview />} />
        <Route path="/revision" element={<ProtectedRoute><Revision /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><UniversalProfile /></ProtectedRoute>} />
        <Route path="/profile/public/:userId" element={<PublicProfile />} />
        <Route path="/roadmap" element={<Roadmap />} />
        <Route path="/contests" element={<Contests />} />
        <Route path="/contests/:id/solve" element={<ProtectedRoute><ContestDetail /></ProtectedRoute>} />
        <Route path="/contests/:id/leaderboard" element={<ContestLeaderboard />} />
      </Routes>
      {!hideNavbar && <AIChatbot />}
    </>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppContent />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
