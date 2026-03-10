import type { Shipment, ShipmentStatus, CreateShipmentPayload } from '@domain/entities/Shipment'
import type { ShipmentRepository } from '@domain/repositories/ShipmentRepository'
import apiClient from '../api/apiClient'

interface ApiShipment {
  id: string
  order_id: string
  carrier: string
  tracking_number: string
  status: string
  created_at: string
  updated_at: string
}

function fromApi(raw: ApiShipment): Shipment {
  return {
    id: raw.id,
    orderId: raw.order_id,
    carrier: raw.carrier,
    trackingNumber: raw.tracking_number,
    status: raw.status.toUpperCase() as ShipmentStatus,
    estimatedDelivery: raw.updated_at,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
  }
}

export class ShipmentRepositoryImpl implements ShipmentRepository {
  async getAll(): Promise<Shipment[]> {
    const { data } = await apiClient.get<{ shipments: ApiShipment[] }>('/shipments')
    return data.shipments.map(fromApi)
  }

  async getById(id: string): Promise<Shipment> {
    const { data } = await apiClient.get<ApiShipment>(`/shipments/${id}`)
    return fromApi(data)
  }

  async create(payload: CreateShipmentPayload): Promise<Shipment> {
    const body = {
      order_id: payload.orderId,
      customer_id: '',
      carrier: payload.carrier,
      destination: { street: '', city: '', country: '' },
    }
    const { data } = await apiClient.post<ApiShipment>('/shipments', body)
    return fromApi(data)
  }

  async updateStatus(id: string, status: ShipmentStatus): Promise<Shipment> {
    const { data } = await apiClient.patch<ApiShipment>(`/shipments/${id}/status`, { status: status.toLowerCase() })
    return fromApi(data)
  }
}
