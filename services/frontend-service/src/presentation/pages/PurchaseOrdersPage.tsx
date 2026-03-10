import { useState } from 'react'
import { AppLayout } from '../components/AppLayout'
import { Modal } from '../components/Modal'
import { StatusBadge } from '../components/StatusBadge'
import { usePurchaseOrders } from '../hooks/usePurchaseOrders'
import type {
  CreatePurchaseOrderPayload,
  PurchaseOrderItem,
  PurchaseOrderStatus,
  PurchaseOrder,
} from '@domain/entities/PurchaseOrder'

const ALL_STATUSES: PurchaseOrderStatus[] = [
  'DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'ORDERED', 'RECEIVED', 'CANCELLED',
]

function fmt(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

const blankItem = (): PurchaseOrderItem => ({ productId: '', productName: '', quantity: 1, unitCost: 0 })

export function PurchaseOrdersPage() {
  const { orders, loading, error, createOrder, updateStatus } = usePurchaseOrders()

  const [showCreate, setShowCreate]   = useState(false)
  const [statusTarget, setStatusTarget] = useState<PurchaseOrder | null>(null)
  const [newStatus, setNewStatus]     = useState<PurchaseOrderStatus>('APPROVED')

  const [form, setForm] = useState({ supplierId: '', supplierName: '', expectedDelivery: '' })
  const [items, setItems] = useState<PurchaseOrderItem[]>([blankItem()])

  const total = items.reduce((s, i) => s + i.quantity * i.unitCost, 0)

  const addItem    = () => setItems(p => [...p, blankItem()])
  const removeItem = (idx: number) => setItems(p => p.filter((_, i) => i !== idx))
  const updateItem = (idx: number, field: keyof PurchaseOrderItem, value: string | number) =>
    setItems(p => p.map((item, i) => i === idx ? { ...item, [field]: value } : item))

  const handleCreate = async () => {
    if (!form.supplierId || !form.supplierName || !form.expectedDelivery) return
    const payload: CreatePurchaseOrderPayload = { ...form, items }
    const ok = await createOrder(payload)
    if (ok) {
      setShowCreate(false)
      setForm({ supplierId: '', supplierName: '', expectedDelivery: '' })
      setItems([blankItem()])
    }
  }

  const handleUpdateStatus = async () => {
    if (!statusTarget) return
    await updateStatus(statusTarget.id, newStatus)
    setStatusTarget(null)
  }

  const pendingApproval = orders.filter(o => o.status === 'PENDING_APPROVAL').length
  const received        = orders.filter(o => o.status === 'RECEIVED').length

  return (
    <AppLayout>
      <div className="page">
        <div className="page-header">
          <div className="page-title-wrap">
            <p className="page-eyebrow">Purchase / Procurement Service</p>
            <h1 className="page-title">PROCUREMENT<span>.</span></h1>
          </div>
          <div className="page-actions">
            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
              + NEW PURCHASE ORDER
            </button>
          </div>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Total POs</span>
            <span className="stat-value">{orders.length}</span>
            <span className="stat-sub">purchase orders</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Pending Approval</span>
            <span className="stat-value accent">{pendingApproval}</span>
            <span className="stat-sub">require action</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Received</span>
            <span className="stat-value success">{received}</span>
            <span className="stat-sub">completed</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Total Value</span>
            <span className="stat-value info">{fmt(orders.reduce((s, o) => s + o.totalCost, 0))}</span>
            <span className="stat-sub">procurement spend</span>
          </div>
        </div>

        <div className="table-wrap">
          <div className="table-toolbar">
            <span className="table-label">Purchase Orders</span>
            <span className="table-count">{orders.length} RECORDS</span>
          </div>

          {loading ? (
            <div className="spinner-wrap"><span className="spinner" /></div>
          ) : orders.length === 0 ? (
            <div className="empty-state">
              <p className="empty-code">[ 0 ]</p>
              <p className="empty-msg">No purchase orders — create one to begin procurement</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>PO ID</th>
                  <th>Supplier</th>
                  <th>Items</th>
                  <th>Total Cost</th>
                  <th>Expected Delivery</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(po => (
                  <tr key={po.id}>
                    <td><span className="td-id">{po.id}</span></td>
                    <td>
                      <span className="td-primary">{po.supplierName}</span>
                      <br />
                      <span style={{ fontSize: '0.55rem', color: 'var(--text-dim)' }}>{po.supplierId}</span>
                    </td>
                    <td>{po.items.length}</td>
                    <td><span className="td-amount">{fmt(po.totalCost)}</span></td>
                    <td style={{ fontSize: '0.6rem', color: 'var(--text-dim)' }}>
                      {new Date(po.expectedDelivery).toLocaleDateString()}
                    </td>
                    <td><StatusBadge status={po.status} /></td>
                    <td>
                      <div className="td-actions">
                        {po.status !== 'RECEIVED' && po.status !== 'CANCELLED' && (
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => { setStatusTarget(po); setNewStatus('APPROVED') }}
                          >
                            UPDATE
                          </button>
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
          title="CREATE PURCHASE ORDER"
          eyebrow="Procurement Service — POST /purchase-orders"
          onClose={() => setShowCreate(false)}
          size="lg"
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setShowCreate(false)}>CANCEL</button>
              <button
                className="btn btn-primary"
                onClick={handleCreate}
                disabled={loading || !form.supplierId || !form.supplierName}
              >
                {loading ? 'CREATING...' : 'CREATE PO →'}
              </button>
            </>
          }
        >
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label">Supplier ID</label>
              <input className="form-input" placeholder="SUP-001" value={form.supplierId}
                onChange={e => setForm(p => ({ ...p, supplierId: e.target.value }))} />
            </div>
            <div className="form-field">
              <label className="form-label">Supplier Name</label>
              <input className="form-input" placeholder="Acme Corp" value={form.supplierName}
                onChange={e => setForm(p => ({ ...p, supplierName: e.target.value }))} />
            </div>
            <div className="form-field">
              <label className="form-label">Expected Delivery</label>
              <input className="form-input" type="date" value={form.expectedDelivery}
                onChange={e => setForm(p => ({ ...p, expectedDelivery: e.target.value }))} />
            </div>
          </div>

          <hr className="form-divider" />
          <div style={{ marginBottom: '0.75rem' }}><span className="form-label">Items</span></div>

          <div className="items-list">
            <div className="item-row" style={{ marginBottom: '-0.25rem' }}>
              <span className="item-row-label">Product ID</span>
              <span className="item-row-label">Product Name</span>
              <span className="item-row-label">Qty</span>
              <span className="item-row-label">Unit Cost</span>
              <span />
            </div>
            {items.map((item, idx) => (
              <div className="item-row" key={idx}>
                <input className="form-input" placeholder="SKU-001" value={item.productId}
                  onChange={e => updateItem(idx, 'productId', e.target.value)} />
                <input className="form-input" placeholder="Product name" value={item.productName}
                  onChange={e => updateItem(idx, 'productName', e.target.value)} />
                <input className="form-input" type="number" min={1} value={item.quantity}
                  onChange={e => updateItem(idx, 'quantity', +e.target.value)} />
                <input className="form-input" type="number" min={0} step={0.01}
                  placeholder="0.00" value={item.unitCost || ''}
                  onChange={e => updateItem(idx, 'unitCost', +e.target.value)} />
                <button className="btn-remove-item" onClick={() => removeItem(idx)} disabled={items.length === 1}>×</button>
              </div>
            ))}
          </div>

          <button className="btn btn-ghost btn-sm" onClick={addItem}>+ ADD ITEM</button>
          {total > 0 && (
            <p className="items-total">TOTAL COST: {fmt(total)}</p>
          )}
        </Modal>
      )}

      {/* UPDATE STATUS MODAL */}
      {statusTarget && (
        <Modal
          title="UPDATE PO STATUS"
          eyebrow={`PUT /purchase-orders/${statusTarget.id}/status`}
          onClose={() => setStatusTarget(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setStatusTarget(null)}>CANCEL</button>
              <button className="btn btn-primary" onClick={handleUpdateStatus}>UPDATE →</button>
            </>
          }
        >
          <div className="form-field">
            <label className="form-label">New Status</label>
            <select className="form-select" value={newStatus}
              onChange={e => setNewStatus(e.target.value as PurchaseOrderStatus)}>
              {ALL_STATUSES.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <p style={{ marginTop: '1rem', fontSize: '0.6rem', color: 'var(--text-dim)', letterSpacing: '0.08em' }}>
            Current: <StatusBadge status={statusTarget.status} />
          </p>
        </Modal>
      )}
    </AppLayout>
  )
}
