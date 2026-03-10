import type { Payment, CreatePaymentPayload, RefundPayload } from '../entities/Payment'

export interface PaymentRepository {
  getAll(): Promise<Payment[]>
  getById(id: string): Promise<Payment>
  create(payload: CreatePaymentPayload): Promise<Payment>
  refund(payload: RefundPayload): Promise<Payment>
}
