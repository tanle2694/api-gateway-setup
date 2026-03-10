import type { InventoryItem, ReserveStockPayload, UpdateStockPayload } from '@domain/entities/InventoryItem'
import type { InventoryRepository } from '@domain/repositories/InventoryRepository'
import apiClient from '../api/apiClient'

interface ApiInventoryItem {
  id: string
  name: string
  stock: number
  reserved: number
}

function fromApi(raw: ApiInventoryItem): InventoryItem {
  return {
    productId: raw.id,
    productName: raw.name,
    sku: raw.id,
    available: raw.stock - raw.reserved,
    reserved: raw.reserved,
    total: raw.stock,
    unit: 'unit',
    reorderLevel: 0,
    lastUpdated: new Date().toISOString(),
  }
}

export class InventoryRepositoryImpl implements InventoryRepository {
  async getAll(): Promise<InventoryItem[]> {
    const { data } = await apiClient.get<{ products: ApiInventoryItem[] }>('/inventory')
    return data.products.map(fromApi)
  }

  async getByProductId(productId: string): Promise<InventoryItem> {
    const { data } = await apiClient.get<ApiInventoryItem>(`/inventory/${productId}`)
    return fromApi(data)
  }

  async reserve(payload: ReserveStockPayload): Promise<void> {
    await apiClient.post('/inventory/reserve', {
      order_id: payload.orderId,
      product_id: payload.productId,
      quantity: payload.quantity,
    })
  }

  async update(payload: UpdateStockPayload): Promise<InventoryItem> {
    const { data } = await apiClient.put<ApiInventoryItem>('/inventory/update', payload)
    return fromApi(data)
  }
}
