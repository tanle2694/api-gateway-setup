import { useState } from 'react'
import { AppLayout } from '../components/AppLayout'
import { Modal } from '../components/Modal'
import { useInventory } from '../hooks/useInventory'
import type { InventoryItem, UpdateStockPayload } from '@domain/entities/InventoryItem'

export function InventoryPage() {
  const { items, loading, error, updateStock } = useInventory()

  const [updateTarget, setUpdateTarget] = useState<InventoryItem | null>(null)
  const [form, setForm] = useState<{ quantity: string; operation: UpdateStockPayload['operation'] }>({
    quantity: '', operation: 'ADD',
  })

  const handleUpdate = async () => {
    if (!updateTarget || !form.quantity) return
    await updateStock({ productId: updateTarget.productId, quantity: +form.quantity, operation: form.operation })
    setUpdateTarget(null)
    setForm({ quantity: '', operation: 'ADD' })
  }

  const lowStock  = items.filter(i => i.available <= i.reorderLevel).length
  const healthy   = items.filter(i => i.available > i.reorderLevel * 2).length
  const totalUnits = items.reduce((s, i) => s + i.total, 0)

  function stockClass(item: InventoryItem) {
    if (item.available <= 0) return 'stock-warn'
    if (item.available <= item.reorderLevel) return 'stock-mid'
    return 'stock-ok'
  }

  return (
    <AppLayout>
      <div className="page">
        <div className="page-header">
          <div className="page-title-wrap">
            <p className="page-eyebrow">Inventory Service</p>
            <h1 className="page-title">INVENTORY<span>.</span></h1>
          </div>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Total SKUs</span>
            <span className="stat-value">{items.length}</span>
            <span className="stat-sub">product lines</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Low / Out of Stock</span>
            <span className="stat-value error">{lowStock}</span>
            <span className="stat-sub">need reorder</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Healthy Stock</span>
            <span className="stat-value success">{healthy}</span>
            <span className="stat-sub">above reorder level ×2</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Total Units</span>
            <span className="stat-value info">{totalUnits.toLocaleString()}</span>
            <span className="stat-sub">across all SKUs</span>
          </div>
        </div>

        <div className="table-wrap">
          <div className="table-toolbar">
            <span className="table-label">Stock Levels</span>
            <span className="table-count">{items.length} SKUS</span>
          </div>

          {loading ? (
            <div className="spinner-wrap"><span className="spinner" /></div>
          ) : items.length === 0 ? (
            <div className="empty-state">
              <p className="empty-code">[ 0 ]</p>
              <p className="empty-msg">No inventory records found</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product ID</th>
                  <th>SKU</th>
                  <th>Name</th>
                  <th>Available</th>
                  <th>Reserved</th>
                  <th>Total</th>
                  <th>Reorder At</th>
                  <th>Last Updated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.productId}>
                    <td><span className="td-id">{item.productId}</span></td>
                    <td><span style={{ fontSize: '0.65rem', letterSpacing: '0.1em' }}>{item.sku}</span></td>
                    <td><span className="td-primary">{item.productName}</span></td>
                    <td>
                      <span className={stockClass(item)} style={{ fontWeight: 700 }}>
                        {item.available} {item.unit}
                      </span>
                    </td>
                    <td><span style={{ color: 'var(--text-mid)' }}>{item.reserved}</span></td>
                    <td>{item.total}</td>
                    <td style={{ color: 'var(--text-dim)', fontSize: '0.6rem' }}>{item.reorderLevel}</td>
                    <td style={{ color: 'var(--text-dim)', fontSize: '0.6rem' }}>
                      {new Date(item.lastUpdated).toLocaleDateString()}
                    </td>
                    <td>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => { setUpdateTarget(item); setForm({ quantity: '', operation: 'ADD' }) }}
                      >
                        ADJUST
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* UPDATE STOCK MODAL */}
      {updateTarget && (
        <Modal
          title="ADJUST STOCK"
          eyebrow={`PUT /inventory/update — ${updateTarget.sku}`}
          onClose={() => setUpdateTarget(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setUpdateTarget(null)}>CANCEL</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={!form.quantity}>
                APPLY →
              </button>
            </>
          }
        >
          <p style={{ fontSize: '0.7rem', marginBottom: '1.25rem', color: 'var(--text-mid)', letterSpacing: '0.06em' }}>
            <strong style={{ color: 'var(--text-bright)' }}>{updateTarget.productName}</strong>
            &nbsp;—&nbsp;Current available: <span style={{ color: 'var(--accent)' }}>{updateTarget.available} {updateTarget.unit}</span>
          </p>
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label">Operation</label>
              <select className="form-select" value={form.operation}
                onChange={e => setForm(p => ({ ...p, operation: e.target.value as UpdateStockPayload['operation'] }))}>
                <option value="ADD">ADD</option>
                <option value="SUBTRACT">SUBTRACT</option>
                <option value="SET">SET</option>
              </select>
            </div>
            <div className="form-field">
              <label className="form-label">Quantity</label>
              <input className="form-input" type="number" min={0} placeholder="0"
                value={form.quantity}
                onChange={e => setForm(p => ({ ...p, quantity: e.target.value }))} />
            </div>
          </div>
        </Modal>
      )}
    </AppLayout>
  )
}
