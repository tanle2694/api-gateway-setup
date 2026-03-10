import { useCallback, useEffect, useState } from 'react'
import type { Payment, RefundPayload } from '@domain/entities/Payment'
import { PaymentUseCases } from '@domain/usecases/PaymentUseCases'
import { PaymentRepositoryImpl } from '@data/repositories/PaymentRepositoryImpl'

const useCases = new PaymentUseCases(new PaymentRepositoryImpl())

export function usePayments() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchPayments = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setPayments(await useCases.listPayments())
    } catch {
      setError('Failed to load payments')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchPayments() }, [fetchPayments])

  const refund = useCallback(async (payload: RefundPayload) => {
    setError(null)
    try {
      const updated = await useCases.refund(payload)
      setPayments(prev => prev.map(p => p.id === payload.paymentId ? updated : p))
    } catch {
      setError('Failed to process refund')
    }
  }, [])

  return { payments, loading, error, fetchPayments, refund }
}
