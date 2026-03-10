import type { Order, CreateOrderPayload, OrderStatus } from '../entities/Order'

export interface OrderRepository {
  getAll(): Promise<Order[]>
  getById(id: string): Promise<Order>
  create(payload: CreateOrderPayload): Promise<Order>
  updateStatus(id: string, status: OrderStatus): Promise<Order>
  cancel(id: string): Promise<Order>
}
