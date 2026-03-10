import { useState } from 'react'
import { AppLayout } from '../components/AppLayout'
import { Modal } from '../components/Modal'
import { StatusBadge } from '../components/StatusBadge'
import { useShipments } from '../hooks/useShipments'
import type { CreateShipmentPayload, Shipment, ShipmentStatus } from '@domain/entities/Shipment'

const ALL_STATUSES: ShipmentStatus[] = ['PENDING', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED', 'FAILED']
const CARRIERS = ['FedEx', 'UPS', 'DHL', 'USPS', 'TNT']

export function ShipmentsPage() {
  const { shipments, loading, error, createShipment, updateStatus } = useShipments()

  const [showCreate, setShowCreate]     = useState(false)
  const [statusTarget, setStatusTarget] = useState<Shipment | null>(null)
  const [newStatus, setNewStatus]       = useState<ShipmentStatus>('PICKED_UP')

  const [form, setForm] = useState<CreateShipmentPayload>({ orderId: '', carrier: '', estimatedDelivery: '' })

  const handleCreate = async () => {
    if (!form.orderId || !form.carrier || !form.estimatedDelivery) return
    const ok = await createShipment(form)
    if (ok) {
      setShowCreate(false)
      setForm({ orderId: '', carrier: '', estimatedDelivery: '' })
    }
  }

  const handleUpdate = async () => {
    if (!statusTarget) return
    await updateStatus(statusTarget.id, newStatus)
    setStatusTarget(null)
  }

  const inTransit  = shipments.filter(s => s.status === 'IN_TRANSIT').length
  const delivered  = shipments.filter(s => s.status === 'DELIVERED').length
  const pending    = shipments.filter(s => s.status === 'PENDING').length
  const failed     = shipments.filter(s => s.status === 'FAILED').length

  return (
    <AppLayout>
      <div className="page">
        <div className="page-header">
          <div className="page-title-wrap">
            <p className="page-eyebrow">Shipping Service</p>
            <h1 className="page-title">SHIPMENTS<span>.</span></h1>
          </div>
          <div className="page-actions">
            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
              + CREATE SHIPMENT
            </button>
          </div>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Total</span>
            <span className="stat-value">{shipments.length}</span>
            <span className="stat-sub">all shipments</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">In Transit</span>
            <span className="stat-value info">{inTransit}</span>
            <span className="stat-sub">on the way</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Delivered</span>
            <span className="stat-value success">{delivered}</span>
            <span className="stat-sub">{pending} pending</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Failed</span>
            <span className="stat-value error">{failed}</span>
            <span className="stat-sub">delivery issues</span>
          </div>
        </div>

        <div className="table-wrap">
          <div className="table-toolbar">
            <span className="table-label">Shipment Tracker</span>
            <span className="table-count">{shipments.length} RECORDS</span>
          </div>

          {loading ? (
            <div className="spinner-wrap"><span className="spinner" /></div>
          ) : shipments.length === 0 ? (
            <div className="empty-state">
              <p className="empty-code">[ 0 ]</p>
              <p className="empty-msg">No shipments — create one for an existing order</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Shipment ID</th>
                  <th>Order ID</th>
                  <th>Carrier</th>
                  <th>Tracking #</th>
                  <th>Est. Delivery</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {shipments.map(s => (
                  <tr key={s.id}>
                    <td><span className="td-id">{s.id}</span></td>
                    <td><span className="td-id">{s.orderId}</span></td>
                    <td><span className="td-primary">{s.carrier}</span></td>
                    <td style={{ fontSize: '0.65rem', letterSpacing: '0.08em' }}>{s.trackingNumber}</td>
                    <td style={{ fontSize: '0.6rem', color: 'var(--text-dim)' }}>
                      {new Date(s.estimatedDelivery).toLocaleDateString()}
                    </td>
                    <td><StatusBadge status={s.status} /></td>
                    <td style={{ fontSize: '0.6rem', color: 'var(--text-dim)' }}>
                      {new Date(s.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      {s.status !== 'DELIVERED' && s.status !== 'FAILED' && (
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => { setStatusTarget(s); setNewStatus('PICKED_UP') }}
                        >
                          UPDATE
                        </button>
                      )}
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
          title="CREATE SHIPMENT"
          eyebrow="Shipping Service — POST /shipments"
          onClose={() => setShowCreate(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setShowCreate(false)}>CANCEL</button>
              <button
                className="btn btn-primary"
                onClick={handleCreate}
                disabled={loading || !form.orderId || !form.carrier || !form.estimatedDelivery}
              >
                {loading ? 'CREATING...' : 'CREATE →'}
              </button>
            </>
          }
        >
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label">Order ID</label>
              <input className="form-input" placeholder="ORD-001" value={form.orderId}
                onChange={e => setForm(p => ({ ...p, orderId: e.target.value }))} />
            </div>
            <div className="form-field">
              <label className="form-label">Carrier</label>
              <select className="form-select" value={form.carrier}
                onChange={e => setForm(p => ({ ...p, carrier: e.target.value }))}>
                <option value="">Select carrier</option>
                {CARRIERS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-field">
              <label className="form-label">Estimated Delivery</label>
              <input className="form-input" type="date" value={form.estimatedDelivery}
                onChange={e => setForm(p => ({ ...p, estimatedDelivery: e.target.value }))} />
            </div>
          </div>
        </Modal>
      )}

      {/* UPDATE STATUS MODAL */}
      {statusTarget && (
        <Modal
          title="UPDATE SHIPMENT STATUS"
          eyebrow={`PUT /shipments/${statusTarget.id}/status`}
          onClose={() => setStatusTarget(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setStatusTarget(null)}>CANCEL</button>
              <button className="btn btn-primary" onClick={handleUpdate}>UPDATE →</button>
            </>
          }
        >
          <p style={{ marginBottom: '1rem', fontSize: '0.65rem', color: 'var(--text-mid)', letterSpacing: '0.06em' }}>
            Carrier: <strong style={{ color: 'var(--text-bright)' }}>{statusTarget.carrier}</strong>
            &nbsp;·&nbsp;Tracking: <span style={{ color: 'var(--accent)' }}>{statusTarget.trackingNumber}</span>
          </p>
          <div className="form-field">
            <label className="form-label">New Status</label>
            <select className="form-select" value={newStatus}
              onChange={e => setNewStatus(e.target.value as ShipmentStatus)}>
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
