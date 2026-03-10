import { AppLayout } from '../components/AppLayout'
import { useOrders } from '../hooks/useOrders'
import { usePayments } from '../hooks/usePayments'
import { useInventory } from '../hooks/useInventory'
import { useShipments } from '../hooks/useShipments'
import { StatusBadge } from '../components/StatusBadge'

const FLOW_STEPS = [
  { num: '01', name: 'Order Service', desc: 'Create & manage orders' },
  { num: '02', name: 'Inventory',     desc: 'Reserve product stock' },
  { num: '03', name: 'Payment',       desc: 'Process transaction' },
  { num: '04', name: 'Shipping',      desc: 'Create & dispatch' },
  { num: '05', name: 'Inventory',     desc: 'Deduct stock on delivery' },
]

function fmt(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

export function DashboardPage() {
  const { orders } = useOrders()
  const { payments } = usePayments()
  const { items: inventory } = useInventory()
  const { shipments } = useShipments()

  const totalRevenue = payments
    .filter(p => p.status === 'COMPLETED')
    .reduce((s, p) => s + p.amount, 0)

  const pendingOrders   = orders.filter(o => o.status === 'PENDING').length
  const lowStockItems   = inventory.filter(i => i.available <= i.reorderLevel).length
  const activeShipments = shipments.filter(s => s.status === 'IN_TRANSIT').length

  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6)

  return (
    <AppLayout>
      <div className="page">
        {/* HEADER */}
        <div className="page-header">
          <div className="page-title-wrap">
            <p className="page-eyebrow">E-Commerce Management System</p>
            <h1 className="page-title">COMMAND<span>.</span>CENTER</h1>
          </div>
          <div className="page-actions">
            <span style={{ fontSize: '0.6rem', letterSpacing: '0.15em', color: 'var(--text-dim)' }}>
              {new Date().toISOString().replace('T', ' ').slice(0, 19)} UTC
            </span>
          </div>
        </div>

        {/* STATS */}
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Total Orders</span>
            <span className="stat-value accent">{orders.length}</span>
            <span className="stat-sub">{pendingOrders} pending</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Revenue</span>
            <span className="stat-value success">{fmt(totalRevenue)}</span>
            <span className="stat-sub">completed payments</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Low Stock SKUs</span>
            <span className="stat-value error">{lowStockItems}</span>
            <span className="stat-sub">need reorder</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">In Transit</span>
            <span className="stat-value info">{activeShipments}</span>
            <span className="stat-sub">active shipments</span>
          </div>
        </div>

        {/* FLOW */}
        <div className="flow-strip">
          {FLOW_STEPS.map((s, i) => (
            <div className="flow-step" key={i}>
              <span className="flow-step-num">STEP {s.num}</span>
              <div className="flow-step-name">{s.name}</div>
              <div className="flow-step-desc">{s.desc}</div>
            </div>
          ))}
        </div>

        {/* RECENT ORDERS */}
        <div className="table-wrap">
          <div className="table-toolbar">
            <span className="table-label">Recent Orders</span>
            <span className="table-count">{recentOrders.length} ITEMS</span>
          </div>
          {recentOrders.length === 0 ? (
            <div className="empty-state">
              <p className="empty-code">[ 0 ]</p>
              <p className="empty-msg">No orders yet — create one from the Orders page</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map(order => (
                  <tr key={order.id}>
                    <td><span className="td-id">{order.id}</span></td>
                    <td><span className="td-primary">{order.customerName}</span></td>
                    <td>{order.items.length}</td>
                    <td><span className="td-amount">{fmt(order.totalAmount)}</span></td>
                    <td><StatusBadge status={order.status} /></td>
                    <td>{new Date(order.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AppLayout>
  )
}
