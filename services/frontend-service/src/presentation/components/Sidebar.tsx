import { NavLink } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const NAV = [
  {
    section: 'Operations',
    items: [
      { to: '/',               label: 'Dashboard',       icon: '◈' },
      { to: '/orders',         label: 'Orders',          icon: '◻' },
      { to: '/purchase-orders', label: 'Procurement',    icon: '◧' },
    ],
  },
  {
    section: 'Services',
    items: [
      { to: '/inventory', label: 'Inventory', icon: '▤' },
      { to: '/payments',  label: 'Payments',  icon: '◈' },
      { to: '/shipments', label: 'Shipments', icon: '▷' },
    ],
  },
]

export function Sidebar() {
  const { handleLogout } = useAuth()

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="sidebar-tag">SYS / EMS</span>
        <div className="sidebar-wordmark">
          E-COM<span>.</span>HUB
        </div>
        <div className="sidebar-system">Management System</div>
      </div>

      <nav className="sidebar-nav">
        {NAV.map(({ section, items }) => (
          <div key={section}>
            <div className="nav-section-label">{section}</div>
            {items.map(({ to, label, icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
              >
                <span className="nav-item-icon">{icon}</span>
                {label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-status">ONLINE — KONG v3.9</div>
        <button className="btn-logout" onClick={handleLogout}>
          ← LOGOUT
        </button>
      </div>
    </aside>
  )
}
