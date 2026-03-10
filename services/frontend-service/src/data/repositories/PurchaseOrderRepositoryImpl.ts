import type { PurchaseOrder, PurchaseOrderItem, PurchaseOrderStatus, CreatePurchaseOrderPayload } from '@domain/entities/PurchaseOrder'
import type { PurchaseOrderRepository } from '@domain/repositories/PurchaseOrderRepository'
import apiClient from '../api/apiClient'

interface ApiPurchaseOrderItem {
  product_id: string
  quantity: number
  unit_cost: number
}

interface ApiPurchaseOrder {
  id: string
  supplier_id: string
  items: ApiPurchaseOrderItem[]
  total_cost: number
  status: string
  created_at: string
  updated_at: string
}

function fromApi(raw: ApiPurchaseOrder): PurchaseOrder {
  return {
    id: raw.id,
    supplierId: raw.supplier_id,
    supplierName: raw.supplier_id,
    items: raw.items.map((i): PurchaseOrderItem => ({
      productId: i.product_id,
      productName: i.product_id,
      quantity: i.quantity,
      unitCost: i.unit_cost,
    })),
    totalCost: raw.total_cost,
    status: raw.status.toUpperCase() as PurchaseOrderStatus,
    createdAt: raw.created_at,
    expectedDelivery: raw.updated_at,
  }
}

export class PurchaseOrderRepositoryImpl implements PurchaseOrderRepository {
  async getAll(): Promise<PurchaseOrder[]> {
    const { data } = await apiClient.get<{ purchase_orders: ApiPurchaseOrder[] }>('/purchase-orders')
    return data.purchase_orders.map(fromApi)
  }

  async getById(id: string): Promise<PurchaseOrder> {
    const { data } = await apiClient.get<ApiPurchaseOrder>(`/purchase-orders/${id}`)
    return fromApi(data)
  }

  async create(payload: CreatePurchaseOrderPayload): Promise<PurchaseOrder> {
    const body = {
      supplier_id: payload.supplierId,
      items: payload.items.map(i => ({
        product_id: i.productId,
        quantity: i.quantity,
        unit_cost: i.unitCost,
      })),
    }
    const { data } = await apiClient.post<ApiPurchaseOrder>('/purchase-orders', body)
    return fromApi(data)
  }

  async updateStatus(id: string, status: PurchaseOrderStatus): Promise<PurchaseOrder> {
    const { data } = await apiClient.put<ApiPurchaseOrder>(`/purchase-orders/${id}/status`, { status: status.toLowerCase() })
    return fromApi(data)
  }
}
