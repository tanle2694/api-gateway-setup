import { useCallback, useEffect, useState } from 'react'
import type { PurchaseOrder, CreatePurchaseOrderPayload, PurchaseOrderStatus } from '@domain/entities/PurchaseOrder'
import { PurchaseOrderUseCases } from '@domain/usecases/PurchaseOrderUseCases'
import { PurchaseOrderRepositoryImpl } from '@data/repositories/PurchaseOrderRepositoryImpl'

const useCases = new PurchaseOrderUseCases(new PurchaseOrderRepositoryImpl())

export function usePurchaseOrders() {
  const [orders, setOrders] = useState<PurchaseOrder[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setOrders(await useCases.listOrders())
    } catch {
      setError('Failed to load purchase orders')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  const createOrder = useCallback(async (payload: CreatePurchaseOrderPayload) => {
    setLoading(true)
    setError(null)
    try {
      const order = await useCases.createOrder(payload)
      setOrders(prev => [order, ...prev])
      return order
    } catch {
      setError('Failed to create purchase order')
    } finally {
      setLoading(false)
    }
  }, [])

  const updateStatus = useCallback(async (id: string, status: PurchaseOrderStatus) => {
    setError(null)
    try {
      const updated = await useCases.updateStatus(id, status)
      setOrders(prev => prev.map(o => o.id === id ? updated : o))
    } catch {
      setError('Failed to update purchase order status')
    }
  }, [])

  return { orders, loading, error, fetchOrders, createOrder, updateStatus }
}
