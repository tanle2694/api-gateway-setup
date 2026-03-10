import type { InventoryItem, ReserveStockPayload, UpdateStockPayload } from '../entities/InventoryItem'

export interface InventoryRepository {
  getAll(): Promise<InventoryItem[]>
  getByProductId(productId: string): Promise<InventoryItem>
  reserve(payload: ReserveStockPayload): Promise<void>
  update(payload: UpdateStockPayload): Promise<InventoryItem>
}
