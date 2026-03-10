import { useAuth } from '../hooks/useAuth'

export function Topbar() {
  const { handleLogout } = useAuth()

  return (
    <header className="topbar">
      <div className="topbar-brand">
        <span className="topbar-tag">SYS / MEDIA</span>
        <span className="topbar-name">API<span>.</span>GATEWAY</span>
      </div>

      <div className="topbar-center">// MEDIA VAULT — E-COMMERCE MANAGEMENT</div>

      <div className="topbar-actions">
        <span className="topbar-status">● ONLINE</span>
        <button className="topbar-logout" onClick={handleLogout}>LOGOUT →</button>
      </div>
    </header>
  )
}
