
import { useState } from 'react'
import MainLayout from '../components/layout/MainLayout'
import WelcomePage from '../components/auth/WelcomePage'
import LoginPage from '../components/auth/LoginPage'
import SignupPage from '../components/auth/SignupPage'
import '../styles/auth.css'

type AuthPage = 'welcome' | 'login' | 'signup' | 'app'

function App() {
  const [currentPage, setCurrentPage] = useState<AuthPage>('welcome')

  if (currentPage === 'welcome') {
    return (
      <WelcomePage
        onGetStarted={() => setCurrentPage('signup')}
        onLogin={() => setCurrentPage('login')}
      />
    )
  }

  if (currentPage === 'login') {
    return (
      <LoginPage
        onLogin={() => setCurrentPage('app')}
        onSignup={() => setCurrentPage('signup')}
        onBack={() => setCurrentPage('welcome')}
      />
    )
  }

  if (currentPage === 'signup') {
    return (
      <SignupPage
        onSignup={() => setCurrentPage('app')}
        onLogin={() => setCurrentPage('login')}
        onBack={() => setCurrentPage('welcome')}
      />
    )
  }

  return <MainLayout />
}

export default App
