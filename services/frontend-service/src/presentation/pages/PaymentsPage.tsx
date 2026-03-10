import { useState } from 'react'
import { AppLayout } from '../components/AppLayout'
import { Modal } from '../components/Modal'
import { StatusBadge } from '../components/StatusBadge'
import { usePayments } from '../hooks/usePayments'
import type { Payment, RefundPayload } from '@domain/entities/Payment'

function fmt(n: number, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(n)
}

export function PaymentsPage() {
  const { payments, loading, error, refund } = usePayments()
  const [refundTarget, setRefundTarget] = useState<Payment | null>(null)
  const [refundForm, setRefundForm] = useState({ amount: '', reason: '' })

  const handleRefund = async () => {
    if (!refundTarget || !refundForm.amount || !refundForm.reason) return
    const payload: RefundPayload = {
      paymentId: refundTarget.id,
      amount: +refundForm.amount,
      reason: refundForm.reason,
    }
    await refund(payload)
    setRefundTarget(null)
    setRefundForm({ amount: '', reason: '' })
  }

  const completed = payments.filter(p => p.status === 'COMPLETED')
  const pending   = payments.filter(p => p.status === 'PENDING').length
  const failed    = payments.filter(p => p.status === 'FAILED').length
  const revenue   = completed.reduce((s, p) => s + p.amount, 0)

  return (
    <AppLayout>
      <div className="page">
        <div className="page-header">
          <div className="page-title-wrap">
            <p className="page-eyebrow">Payment Service</p>
            <h1 className="page-title">PAYMENTS<span>.</span></h1>
          </div>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Total Transactions</span>
            <span className="stat-value">{payments.length}</span>
            <span className="stat-sub">all time</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Completed Revenue</span>
            <span className="stat-value success">{fmt(revenue)}</span>
            <span className="stat-sub">{completed.length} transactions</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Pending</span>
            <span className="stat-value accent">{pending}</span>
            <span className="stat-sub">awaiting processing</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Failed</span>
            <span className="stat-value error">{failed}</span>
            <span className="stat-sub">require attention</span>
          </div>
        </div>

        <div className="table-wrap">
          <div className="table-toolbar">
            <span className="table-label">Transaction Ledger</span>
            <span className="table-count">{payments.length} RECORDS</span>
          </div>

          {loading ? (
            <div className="spinner-wrap"><span className="spinner" /></div>
          ) : payments.length === 0 ? (
            <div className="empty-state">
              <p className="empty-code">[ 0 ]</p>
              <p className="empty-msg">No payment records — payments are created by Order Service</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Payment ID</th>
                  <th>Order ID</th>
                  <th>Amount</th>
                  <th>Currency</th>
                  <th>Method</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Processed</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {payments.map(p => (
                  <tr key={p.id}>
                    <td><span className="td-id">{p.id}</span></td>
                    <td><span className="td-id">{p.orderId}</span></td>
                    <td><span className="td-amount">{fmt(p.amount, p.currency)}</span></td>
                    <td style={{ fontSize: '0.6rem', letterSpacing: '0.1em' }}>{p.currency}</td>
                    <td style={{ fontSize: '0.65rem' }}>{p.method.replace(/_/g, ' ')}</td>
                    <td><StatusBadge status={p.status} /></td>
                    <td style={{ fontSize: '0.6rem', color: 'var(--text-dim)' }}>
                      {new Date(p.createdAt).toLocaleDateString()}
                    </td>
                    <td style={{ fontSize: '0.6rem', color: 'var(--text-dim)' }}>
                      {p.processedAt ? new Date(p.processedAt).toLocaleDateString() : '—'}
                    </td>
                    <td>
                      {p.status === 'COMPLETED' && (
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => { setRefundTarget(p); setRefundForm({ amount: String(p.amount), reason: '' }) }}
                        >
                          REFUND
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

      {/* REFUND MODAL */}
      {refundTarget && (
        <Modal
          title="PROCESS REFUND"
          eyebrow="POST /payments/refund"
          onClose={() => setRefundTarget(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setRefundTarget(null)}>CANCEL</button>
              <button
                className="btn btn-danger"
                onClick={handleRefund}
                disabled={!refundForm.amount || !refundForm.reason}
              >
                CONFIRM REFUND
              </button>
            </>
          }
        >
          <p style={{ fontSize: '0.7rem', marginBottom: '1.25rem', color: 'var(--text-mid)', letterSpacing: '0.06em' }}>
            Payment <span style={{ color: 'var(--text-dim)' }}>{refundTarget.id}</span>
            &nbsp;—&nbsp;Original amount: <span style={{ color: 'var(--accent)' }}>{fmt(refundTarget.amount, refundTarget.currency)}</span>
          </p>
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label">Refund Amount</label>
              <input className="form-input" type="number" min={0} step={0.01}
                value={refundForm.amount}
                onChange={e => setRefundForm(p => ({ ...p, amount: e.target.value }))} />
            </div>
            <div className="form-field form-grid-full">
              <label className="form-label">Reason</label>
              <input className="form-input" placeholder="Customer request, damaged goods..."
                value={refundForm.reason}
                onChange={e => setRefundForm(p => ({ ...p, reason: e.target.value }))} />
            </div>
          </div>
        </Modal>
      )}
    </AppLayout>
  )
}
