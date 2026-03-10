import type { Shipment, CreateShipmentPayload, ShipmentStatus } from '../entities/Shipment'

export interface ShipmentRepository {
  getAll(): Promise<Shipment[]>
  getById(id: string): Promise<Shipment>
  create(payload: CreateShipmentPayload): Promise<Shipment>
  updateStatus(id: string, status: ShipmentStatus): Promise<Shipment>
}
