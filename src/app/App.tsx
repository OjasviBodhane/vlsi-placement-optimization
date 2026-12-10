
import { useEffect, useState } from 'react'
import LoginPage from '../components/auth/LoginPage'
import SignupPage from '../components/auth/SignupPage'
import WelcomePage from '../components/auth/WelcomePage'
import MainLayout from '../components/layout/MainLayout'
import {
  clearAccessToken,
  getApiErrorStatus,
  getAccessToken,
  getCurrentUser,
  login,
  saveAccessToken,
  signup,
  type AuthUser,
} from '../services/api'
import '../styles/auth.css'

function App() {
  const [page, setPage] = useState<'welcome' | 'login' | 'signup'>('welcome')
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null)
  const [isCheckingSession, setIsCheckingSession] = useState(true)
  const [loginSuccessMessage, setLoginSuccessMessage] = useState('')

  useEffect(() => {
    let isMounted = true
    const handleUnauthorized = () => {
      if (isMounted) {
        setCurrentUser(null)
        setPage('welcome')
        setIsCheckingSession(false)
      }
    }

    window.addEventListener('auth:unauthorized', handleUnauthorized)
    if (!getAccessToken()) {
      setIsCheckingSession(false)
    } else {
      getCurrentUser()
        .then((user) => {
          if (isMounted) setCurrentUser(user)
        })
        .catch((error: unknown) => {
          if (getApiErrorStatus(error) === 401) clearAccessToken()
          if (isMounted) setCurrentUser(null)
        })
        .finally(() => {
          if (isMounted) setIsCheckingSession(false)
        })
    }

    return () => {
      isMounted = false
      window.removeEventListener('auth:unauthorized', handleUnauthorized)
    }
  }, [])

  async function handleLogin(
    email: string,
    password: string,
    rememberMe: boolean,
  ) {
    const result = await login(email, password)
    saveAccessToken(result.access_token, rememberMe)
    setCurrentUser(result.user)
    setLoginSuccessMessage('')
  }

  async function handleSignup(
    fullName: string,
    email: string,
    password: string,
  ) {
    const result = await signup(fullName, email, password)
    setLoginSuccessMessage(result.message)
    setPage('login')
  }

  function handleLogout() {
    clearAccessToken()
    setCurrentUser(null)
    setPage('welcome')
  }

  if (isCheckingSession) {
    return <main className="auth-session-check">Checking your session...</main>
  }

  if (currentUser) {
    return <MainLayout onLogout={handleLogout} />
  }

  if (page === 'login') {
    return (
      <LoginPage
        onLogin={handleLogin}
        onSignup={() => {
          setLoginSuccessMessage('')
          setPage('signup')
        }}
        onBack={() => setPage('welcome')}
        successMessage={loginSuccessMessage}
      />
    )
  }

  if (page === 'signup') {
    return (
      <SignupPage
        onSignup={handleSignup}
        onLogin={() => setPage('login')}
        onBack={() => setPage('welcome')}
      />
    )
  }

  return (
    <WelcomePage
      onGetStarted={() => setPage('signup')}
      onLogin={() => {
        setLoginSuccessMessage('')
        setPage('login')
      }}
    />
  )
}

export default App