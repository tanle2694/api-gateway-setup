import type { OrderRepository } from '../repositories/OrderRepository'
import type { CreateOrderPayload, OrderStatus } from '../entities/Order'

export class OrderUseCases {
  constructor(private readonly repo: OrderRepository) {}

  listOrders() { return this.repo.getAll() }
  getOrder(id: string) { return this.repo.getById(id) }
  createOrder(payload: CreateOrderPayload) { return this.repo.create(payload) }
  updateStatus(id: string, status: OrderStatus) { return this.repo.updateStatus(id, status) }
  cancelOrder(id: string) { return this.repo.cancel(id) }
}
