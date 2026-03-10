import type { PurchaseOrder, CreatePurchaseOrderPayload, PurchaseOrderStatus } from '../entities/PurchaseOrder'

export interface PurchaseOrderRepository {
  getAll(): Promise<PurchaseOrder[]>
  getById(id: string): Promise<PurchaseOrder>
  create(payload: CreatePurchaseOrderPayload): Promise<PurchaseOrder>
  updateStatus(id: string, status: PurchaseOrderStatus): Promise<PurchaseOrder>
}
