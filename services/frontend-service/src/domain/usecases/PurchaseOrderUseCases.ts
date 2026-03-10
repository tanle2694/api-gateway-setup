import type { PurchaseOrderRepository } from '../repositories/PurchaseOrderRepository'
import type { CreatePurchaseOrderPayload, PurchaseOrderStatus } from '../entities/PurchaseOrder'

export class PurchaseOrderUseCases {
  constructor(private readonly repo: PurchaseOrderRepository) {}

  listOrders() { return this.repo.getAll() }
  getOrder(id: string) { return this.repo.getById(id) }
  createOrder(payload: CreatePurchaseOrderPayload) { return this.repo.create(payload) }
  updateStatus(id: string, status: PurchaseOrderStatus) { return this.repo.updateStatus(id, status) }
}
