export type PurchaseOrderStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'ORDERED'
  | 'RECEIVED'
  | 'CANCELLED'

export interface PurchaseOrderItem {
  productId: string
  productName: string
  quantity: number
  unitCost: number
}

export interface PurchaseOrder {
  id: string
  supplierId: string
  supplierName: string
  items: PurchaseOrderItem[]
  totalCost: number
  status: PurchaseOrderStatus
  createdAt: string
  expectedDelivery: string
}

export interface CreatePurchaseOrderPayload {
  supplierId: string
  supplierName: string
  items: PurchaseOrderItem[]
  expectedDelivery: string
}
