import { type FormEvent, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import '../styles/login.css'

const STATS = [
  { label: 'GATEWAY STATUS', value: 'KONG v3.9', cls: '' },
  { label: 'AUTH PROVIDER',  value: 'KEYCLOAK',  cls: '' },
  { label: 'REALM',          value: 'DEMO',       cls: '' },
  { label: 'NETWORK',        value: '● ONLINE',   cls: 'online' },
]

export function LoginPage() {
  const navigate = useNavigate()
  const { handleLogin, isAuthenticated, loading, error } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [time, setTime] = useState('')

  useEffect(() => {
    if (isAuthenticated) navigate('/', { replace: true })
  }, [isAuthenticated, navigate])

  useEffect(() => {
    const tick = () => setTime(new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC')
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    await handleLogin(username, password)
  }

  return (
    <div className="login-root">
      {/* LEFT PANEL */}
      <aside className="login-left">
        <div className="left-brand">
          <span className="brand-tag">SYS / AUTH</span>
          <h2 className="left-wordmark">
            API<span>.</span>GATEWAY<br />
            <span>ACCESS</span>
          </h2>
        </div>

        <div className="left-stats">
          <div className="stat-row">
            <span className="stat-label">TIMESTAMP</span>
            <span className="stat-value" style={{ fontSize: '0.6rem' }}>{time}</span>
          </div>
          {STATS.map((s) => (
            <div className="stat-row" key={s.label}>
              <span className="stat-label">{s.label}</span>
              <span className={`stat-value ${s.cls}`}>{s.value}</span>
            </div>
          ))}
        </div>

        <div className="left-hero" aria-hidden="true">ACCESS</div>
      </aside>

      {/* RIGHT PANEL */}
      <main className="login-right">
        <div className="form-wrapper">
          <header className="form-header">
            <p className="form-eyebrow">Secure Terminal — v1.0</p>
            <h1 className="form-title">
              INITIALIZE
              <span className="title-accent">SESSION<span className="cursor" /></span>
            </h1>
            <div className="form-divider" />
          </header>

          <form onSubmit={onSubmit} noValidate>
            {error && (
              <div className="error-box" role="alert">
                {error}
              </div>
            )}

            <div className="field-group">
              <div className="field">
                <label className="field-label" htmlFor="username">Identifier</label>
                <input
                  id="username"
                  className="field-input"
                  type="text"
                  autoComplete="username"
                  placeholder="testuser"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={loading}
                  required
                />
                <span className="field-line" />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="password">Passkey</label>
                <input
                  id="password"
                  className="field-input"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  required
                />
                <span className="field-line" />
              </div>
            </div>

            <button className="submit-btn" type="submit" disabled={loading || !username || !password}>
              <span className="submit-btn-inner">
                {loading && <span className="spinner" />}
                {loading ? 'AUTHENTICATING...' : 'AUTHENTICATE →'}
              </span>
            </button>
          </form>

          <footer className="form-footer">
            <span className="footer-dot" />
            <span>Secured by Keycloak · Routed via Kong</span>
          </footer>
        </div>
      </main>
    </div>
  )
}
