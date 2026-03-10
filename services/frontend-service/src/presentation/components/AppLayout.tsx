import type { ReactNode } from 'react'
import { Sidebar } from './Sidebar'
import '../styles/dashboard.css'

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-area">
        {children}
        <footer className="status-bar">
          <span className="status-dot" />
          <div className="status-item"><span>GATEWAY</span><span>KONG v3.9</span></div>
          <div className="status-item"><span>AUTH</span><span>KEYCLOAK / DEMO</span></div>
          <div className="status-item"><span>SERVICES</span><span>5 ACTIVE</span></div>
        </footer>
      </div>
    </div>
  )
}
