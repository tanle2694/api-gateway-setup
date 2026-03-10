import type { ShipmentRepository } from '../repositories/ShipmentRepository'
import type { CreateShipmentPayload, ShipmentStatus } from '../entities/Shipment'

export class ShipmentUseCases {
  constructor(private readonly repo: ShipmentRepository) {}

  listShipments() { return this.repo.getAll() }
  getShipment(id: string) { return this.repo.getById(id) }
  createShipment(payload: CreateShipmentPayload) { return this.repo.create(payload) }
  updateStatus(id: string, status: ShipmentStatus) { return this.repo.updateStatus(id, status) }
}
