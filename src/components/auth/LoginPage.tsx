
import { useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Cpu,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import { getApiErrorMessage } from '../../services/api'

interface LoginPageProps {
  onLogin: (email: string, password: string, rememberMe: boolean) => Promise<void>
  onSignup: () => void
  onBack: () => void
  successMessage?: string
}

function LoginPage({
  onLogin,
  onSignup,
  onBack,
  successMessage,
}: LoginPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!email.trim() || !password.trim()) {
      setError('Please enter both your email and password.')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.')
      return
    }

    setIsLoading(true)
    try {
      await onLogin(email.trim(), password, rememberMe)
    } catch (loginError: unknown) {
      setError(getApiErrorMessage(loginError))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-topbar">
        <button
          type="button"
          className="auth-back-button"
          onClick={onBack}
        >
          <ArrowLeft size={17} />
          Back to Home
        </button>

        <div className="auth-brand">
          <div className="auth-brand-icon">
            <Cpu size={23} />
          </div>
          <span>VLSI Placement Studio</span>
        </div>
      </div>

      <main className="auth-main">
        <section className="auth-card">
          <div className="auth-card-heading">
            <div className="auth-heading-icon">
              <LockKeyhole size={25} />
            </div>

            <h1>Welcome Back</h1>
            <p>Log in to continue to your design workspace.</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="auth-field">
              <label htmlFor="login-email">Email Address</label>

              <div className="auth-input-wrapper">
                <Mail size={18} />

                <input
                  id="login-email"
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="login-password">Password</label>

              <div className="auth-input-wrapper">
                <LockKeyhole size={18} />

                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                />

                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword ? 'Hide password' : 'Show password'
                  }
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            <div className="auth-form-options">
              <label className="auth-checkbox">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                className="auth-text-button"
                onClick={() =>
                  setError(
                    'Password recovery will be available after backend integration.',
                  )
                }
              >
                Forgot Password?
              </button>
            </div>

            {error && (
              <div className="auth-message" role="alert">
                {error}
              </div>
            )}

            {successMessage && (
              <div className="auth-success-message" role="status">
                {successMessage}
              </div>
            )}

            <button
              type="submit"
              className="auth-submit-button"
              disabled={isLoading}
            >
              {isLoading ? 'Logging in...' : 'Log In'}
              {!isLoading && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="auth-divider">
            <span>OR</span>
          </div>

          <p className="auth-switch-text">
            Don't have an account?{' '}
            <button type="button" onClick={onSignup}>
              Create Account
            </button>
          </p>

          <div className="auth-security-note">
            <ShieldCheck size={17} />
            <span>Continue to your VLSI design workspace.</span>
          </div>
        </section>
      </main>

      <footer className="auth-footer">
        © 2026 VLSI Placement Studio. All rights reserved.
      </footer>
    </div>
  )
}

export default LoginPage
