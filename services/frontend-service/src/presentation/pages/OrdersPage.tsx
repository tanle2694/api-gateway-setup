import { useState } from 'react'
import { AppLayout } from '../components/AppLayout'
import { Modal } from '../components/Modal'
import { StatusBadge } from '../components/StatusBadge'
import { useOrders } from '../hooks/useOrders'
import type { CreateOrderPayload, OrderItem, OrderStatus, Order } from '@domain/entities/Order'

const ALL_STATUSES: OrderStatus[] = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']

function fmt(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

const blankItem = (): OrderItem => ({ productId: '', productName: '', quantity: 1, unitPrice: 0 })

export function OrdersPage() {
  const { orders, loading, error, createOrder, updateStatus, cancelOrder } = useOrders()

  const [showCreate, setShowCreate] = useState(false)
  const [statusTarget, setStatusTarget] = useState<Order | null>(null)
  const [newStatus, setNewStatus]     = useState<OrderStatus>('PROCESSING')

  // Create form state
  const [form, setForm] = useState({ customerId: '', customerName: '' })
  const [items, setItems] = useState<OrderItem[]>([blankItem()])

  const total = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0)

  const addItem   = () => setItems(p => [...p, blankItem()])
  const removeItem = (idx: number) => setItems(p => p.filter((_, i) => i !== idx))
  const updateItem = (idx: number, field: keyof OrderItem, value: string | number) =>
    setItems(p => p.map((item, i) => i === idx ? { ...item, [field]: value } : item))

  const handleCreate = async () => {
    if (!form.customerId || !form.customerName || items.some(i => !i.productId)) return
    const payload: CreateOrderPayload = { ...form, items }
    const ok = await createOrder(payload)
    if (ok) {
      setShowCreate(false)
      setForm({ customerId: '', customerName: '' })
      setItems([blankItem()])
    }
  }

  const handleUpdateStatus = async () => {
    if (!statusTarget) return
    await updateStatus(statusTarget.id, newStatus)
    setStatusTarget(null)
  }

  const pendingCount    = orders.filter(o => o.status === 'PENDING').length
  const processingCount = orders.filter(o => o.status === 'PROCESSING').length
  const completedCount  = orders.filter(o => o.status === 'DELIVERED').length
  const cancelledCount  = orders.filter(o => o.status === 'CANCELLED').length

  return (
    <AppLayout>
      <div className="page">
        {/* HEADER */}
        <div className="page-header">
          <div className="page-title-wrap">
            <p className="page-eyebrow">Order Service</p>
            <h1 className="page-title">ORDERS<span>.</span></h1>
          </div>
          <div className="page-actions">
            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
              + NEW ORDER
            </button>
          </div>
        </div>

        {error && <div className="error-banner">{error}</div>}

        {/* STATS */}
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Total</span>
            <span className="stat-value">{orders.length}</span>
            <span className="stat-sub">all orders</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Pending</span>
            <span className="stat-value accent">{pendingCount}</span>
            <span className="stat-sub">awaiting action</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Processing</span>
            <span className="stat-value info">{processingCount}</span>
            <span className="stat-sub">in progress</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Delivered</span>
            <span className="stat-value success">{completedCount}</span>
            <span className="stat-sub">{cancelledCount} cancelled</span>
          </div>
        </div>

        {/* TABLE */}
        <div className="table-wrap">
          <div className="table-toolbar">
            <span className="table-label">Order History</span>
            <span className="table-count">{orders.length} RECORDS</span>
          </div>

          {loading ? (
            <div className="spinner-wrap"><span className="spinner" /></div>
          ) : orders.length === 0 ? (
            <div className="empty-state">
              <p className="empty-code">[ 0 ]</p>
              <p className="empty-msg">No orders found — create your first order</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Customer ID</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(order => (
                  <tr key={order.id}>
                    <td><span className="td-id">{order.id}</span></td>
                    <td><span className="td-primary">{order.customerName}</span></td>
                    <td><span className="td-id">{order.customerId}</span></td>
                    <td>{order.items.length} item{order.items.length !== 1 ? 's' : ''}</td>
                    <td><span className="td-amount">{fmt(order.totalAmount)}</span></td>
                    <td><StatusBadge status={order.status} /></td>
                    <td style={{ fontSize: '0.6rem', color: 'var(--text-dim)' }}>
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <div className="td-actions">
                        {order.status !== 'CANCELLED' && order.status !== 'DELIVERED' && (
                          <>
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => { setStatusTarget(order); setNewStatus('PROCESSING') }}
                            >
                              UPDATE
                            </button>
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => cancelOrder(order.id)}
                            >
                              CANCEL
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* CREATE MODAL */}
      {showCreate && (
        <Modal
          title="CREATE ORDER"
          eyebrow="Order Service — POST /orders"
          onClose={() => setShowCreate(false)}
          size="lg"
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setShowCreate(false)}>CANCEL</button>
              <button
                className="btn btn-primary"
                onClick={handleCreate}
                disabled={loading || !form.customerId || !form.customerName}
              >
                {loading ? 'CREATING...' : 'CREATE ORDER →'}
              </button>
            </>
          }
        >
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label">Customer ID</label>
              <input
                className="form-input"
                placeholder="CUST-001"
                value={form.customerId}
                onChange={e => setForm(p => ({ ...p, customerId: e.target.value }))}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Customer Name</label>
              <input
                className="form-input"
                placeholder="Jane Doe"
                value={form.customerName}
                onChange={e => setForm(p => ({ ...p, customerName: e.target.value }))}
              />
            </div>
          </div>

          <hr className="form-divider" />

          <div style={{ marginBottom: '0.75rem' }}>
            <span className="form-label">Order Items</span>
          </div>

          <div className="items-list">
            {/* column headers */}
            <div className="item-row" style={{ marginBottom: '-0.25rem' }}>
              <span className="item-row-label">Product ID</span>
              <span className="item-row-label">Product Name</span>
              <span className="item-row-label">Qty</span>
              <span className="item-row-label">Unit Price</span>
              <span />
            </div>
            {items.map((item, idx) => (
              <div className="item-row" key={idx}>
                <input
                  className="form-input"
                  placeholder="SKU-001"
                  value={item.productId}
                  onChange={e => updateItem(idx, 'productId', e.target.value)}
                />
                <input
                  className="form-input"
                  placeholder="Product name"
                  value={item.productName}
                  onChange={e => updateItem(idx, 'productName', e.target.value)}
                />
                <input
                  className="form-input"
                  type="number"
                  min={1}
                  value={item.quantity}
                  onChange={e => updateItem(idx, 'quantity', +e.target.value)}
                />
                <input
                  className="form-input"
                  type="number"
                  min={0}
                  step={0.01}
                  placeholder="0.00"
                  value={item.unitPrice || ''}
                  onChange={e => updateItem(idx, 'unitPrice', +e.target.value)}
                />
                <button
                  className="btn-remove-item"
                  onClick={() => removeItem(idx)}
                  disabled={items.length === 1}
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <button className="btn btn-ghost btn-sm" onClick={addItem}>+ ADD ITEM</button>
          {total > 0 && (
            <p className="items-total">TOTAL: {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(total)}</p>
          )}
        </Modal>
      )}

      {/* UPDATE STATUS MODAL */}
      {statusTarget && (
        <Modal
          title="UPDATE ORDER STATUS"
          eyebrow={`PUT /orders/${statusTarget.id}/status`}
          onClose={() => setStatusTarget(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setStatusTarget(null)}>CANCEL</button>
              <button className="btn btn-primary" onClick={handleUpdateStatus}>
                UPDATE →
              </button>
            </>
          }
        >
          <div className="form-field">
            <label className="form-label">New Status</label>
            <select
              className="form-select"
              value={newStatus}
              onChange={e => setNewStatus(e.target.value as OrderStatus)}
            >
              {ALL_STATUSES.filter(s => s !== 'CANCELLED').map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <p style={{ marginTop: '1rem', fontSize: '0.6rem', color: 'var(--text-dim)', letterSpacing: '0.08em' }}>
            Current status: <StatusBadge status={statusTarget.status} />
          </p>
        </Modal>
      )}
    </AppLayout>
  )
}
