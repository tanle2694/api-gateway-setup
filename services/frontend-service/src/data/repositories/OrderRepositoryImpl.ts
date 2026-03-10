import type { Order, OrderItem, CreateOrderPayload, OrderStatus } from '@domain/entities/Order'
import type { OrderRepository } from '@domain/repositories/OrderRepository'
import apiClient from '../api/apiClient'

interface ApiOrderItem {
  product_id: string
  quantity: number
  unit_price: number
}

interface ApiOrder {
  id: string
  customer_id: string
  items: ApiOrderItem[]
  total: number
  status: string
  created_at: string
  updated_at: string
}

function fromApi(raw: ApiOrder): Order {
  return {
    id: raw.id,
    customerId: raw.customer_id,
    customerName: raw.customer_id,
    items: raw.items.map((i): OrderItem => ({
      productId: i.product_id,
      productName: i.product_id,
      quantity: i.quantity,
      unitPrice: i.unit_price,
    })),
    totalAmount: raw.total,
    status: raw.status.toUpperCase() as OrderStatus,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
  }
}

export class OrderRepositoryImpl implements OrderRepository {
  async getAll(): Promise<Order[]> {
    const { data } = await apiClient.get<{ orders: ApiOrder[] }>('/orders')
    return data.orders.map(fromApi)
  }

  async getById(id: string): Promise<Order> {
    const { data } = await apiClient.get<ApiOrder>(`/orders/${id}`)
    return fromApi(data)
  }

  async create(payload: CreateOrderPayload): Promise<Order> {
    const body = {
      customer_id: payload.customerId,
      items: payload.items.map(i => ({
        product_id: i.productId,
        quantity: i.quantity,
        unit_price: i.unitPrice,
      })),
    }
    const { data } = await apiClient.post<ApiOrder>('/orders', body)
    return fromApi(data)
  }

  async updateStatus(id: string, status: OrderStatus): Promise<Order> {
    const { data } = await apiClient.patch<ApiOrder>(`/orders/${id}/status`, { status: status.toLowerCase() })
    return fromApi(data)
  }

  async cancel(id: string): Promise<Order> {
    const { data } = await apiClient.patch<ApiOrder>(`/orders/${id}/status`, { status: 'cancelled' })
    return fromApi(data)
  }
}
