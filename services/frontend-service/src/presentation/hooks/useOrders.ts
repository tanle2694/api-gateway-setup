import { useCallback, useEffect, useState } from 'react'
import type { Order, CreateOrderPayload, OrderStatus } from '@domain/entities/Order'
import { OrderUseCases } from '@domain/usecases/OrderUseCases'
import { OrderRepositoryImpl } from '@data/repositories/OrderRepositoryImpl'

const useCases = new OrderUseCases(new OrderRepositoryImpl())

export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setOrders(await useCases.listOrders())
    } catch {
      setError('Failed to load orders')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  const createOrder = useCallback(async (payload: CreateOrderPayload) => {
    setLoading(true)
    setError(null)
    try {
      const order = await useCases.createOrder(payload)
      setOrders(prev => [order, ...prev])
      return order
    } catch {
      setError('Failed to create order')
    } finally {
      setLoading(false)
    }
  }, [])

  const updateStatus = useCallback(async (id: string, status: OrderStatus) => {
    setError(null)
    try {
      const updated = await useCases.updateStatus(id, status)
      setOrders(prev => prev.map(o => o.id === id ? updated : o))
    } catch {
      setError('Failed to update order status')
    }
  }, [])

  const cancelOrder = useCallback(async (id: string) => {
    setError(null)
    try {
      const updated = await useCases.cancelOrder(id)
      setOrders(prev => prev.map(o => o.id === id ? updated : o))
    } catch {
      setError('Failed to cancel order')
    }
  }, [])

  return { orders, loading, error, fetchOrders, createOrder, updateStatus, cancelOrder }
}
