export type ShipmentStatus =
  | 'PENDING'
  | 'PICKED_UP'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'FAILED'

export interface Shipment {
  id: string
  orderId: string
  carrier: string
  trackingNumber: string
  status: ShipmentStatus
  estimatedDelivery: string
  createdAt: string
  updatedAt: string
}

export interface CreateShipmentPayload {
  orderId: string
  carrier: string
  estimatedDelivery: string
}
