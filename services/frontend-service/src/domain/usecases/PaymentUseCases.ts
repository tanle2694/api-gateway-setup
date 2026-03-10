import type { PaymentRepository } from '../repositories/PaymentRepository'
import type { CreatePaymentPayload, RefundPayload } from '../entities/Payment'

export class PaymentUseCases {
  constructor(private readonly repo: PaymentRepository) {}

  listPayments() { return this.repo.getAll() }
  getPayment(id: string) { return this.repo.getById(id) }
  processPayment(payload: CreatePaymentPayload) { return this.repo.create(payload) }
  refund(payload: RefundPayload) { return this.repo.refund(payload) }
}
