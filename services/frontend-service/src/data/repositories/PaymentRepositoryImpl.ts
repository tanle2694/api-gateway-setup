import type { Payment, PaymentMethod, PaymentStatus, CreatePaymentPayload, RefundPayload } from '@domain/entities/Payment'
import type { PaymentRepository } from '@domain/repositories/PaymentRepository'
import apiClient from '../api/apiClient'

interface ApiPayment {
  id: string
  order_id: string
  customer_id: string
  amount: number
  currency: string
  payment_method: string
  status: string
  created_at?: string
  processed_at?: string
}

function fromApi(raw: ApiPayment): Payment {
  return {
    id: raw.id,
    orderId: raw.order_id,
    amount: raw.amount,
    currency: raw.currency,
    method: raw.payment_method.toUpperCase() as PaymentMethod,
    status: raw.status.toUpperCase() as PaymentStatus,
    createdAt: raw.created_at ?? new Date().toISOString(),
    processedAt: raw.processed_at,
  }
}

export class PaymentRepositoryImpl implements PaymentRepository {
  async getAll(): Promise<Payment[]> {
    const { data } = await apiClient.get<{ payments: ApiPayment[] }>('/payments')
    return data.payments.map(fromApi)
  }

  async getById(id: string): Promise<Payment> {
    const { data } = await apiClient.get<ApiPayment>(`/payments/${id}`)
    return fromApi(data)
  }

  async create(payload: CreatePaymentPayload): Promise<Payment> {
    const body = {
      order_id: payload.orderId,
      customer_id: '',
      amount: payload.amount,
      currency: payload.currency,
      payment_method: payload.method.toLowerCase(),
    }
    const { data } = await apiClient.post<ApiPayment>('/payments', body)
    return fromApi(data)
  }

  async refund(payload: RefundPayload): Promise<Payment> {
    const { data } = await apiClient.post<ApiPayment>(`/payments/${payload.paymentId}/refund`, {
      reason: payload.reason,
      amount: payload.amount,
    })
    return fromApi(data)
  }
}
