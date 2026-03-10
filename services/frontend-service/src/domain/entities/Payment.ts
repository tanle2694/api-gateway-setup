export type PaymentStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'REFUNDED'

export type PaymentMethod = 'CARD' | 'BANK_TRANSFER' | 'WALLET'

export interface Payment {
  id: string
  orderId: string
  amount: number
  currency: string
  method: PaymentMethod
  status: PaymentStatus
  createdAt: string
  processedAt?: string
}

export interface CreatePaymentPayload {
  orderId: string
  amount: number
  currency: string
  method: PaymentMethod
}

export interface RefundPayload {
  paymentId: string
  amount: number
  reason: string
}
