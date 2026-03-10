import { useCallback, useEffect, useState } from 'react'
import type { InventoryItem, UpdateStockPayload } from '@domain/entities/InventoryItem'
import { InventoryUseCases } from '@domain/usecases/InventoryUseCases'
import { InventoryRepositoryImpl } from '@data/repositories/InventoryRepositoryImpl'

const useCases = new InventoryUseCases(new InventoryRepositoryImpl())

export function useInventory() {
  const [items, setItems] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchInventory = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setItems(await useCases.listInventory())
    } catch {
      setError('Failed to load inventory')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchInventory() }, [fetchInventory])

  const updateStock = useCallback(async (payload: UpdateStockPayload) => {
    setError(null)
    try {
      const updated = await useCases.updateStock(payload)
      setItems(prev => prev.map(i => i.productId === payload.productId ? updated : i))
    } catch {
      setError('Failed to update stock')
    }
  }, [])

  return { items, loading, error, fetchInventory, updateStock }
}
