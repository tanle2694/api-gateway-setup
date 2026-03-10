import type { InventoryRepository } from '../repositories/InventoryRepository'
import type { ReserveStockPayload, UpdateStockPayload } from '../entities/InventoryItem'

export class InventoryUseCases {
  constructor(private readonly repo: InventoryRepository) {}

  listInventory() { return this.repo.getAll() }
  getItem(productId: string) { return this.repo.getByProductId(productId) }
  reserveStock(payload: ReserveStockPayload) { return this.repo.reserve(payload) }
  updateStock(payload: UpdateStockPayload) { return this.repo.update(payload) }
}
