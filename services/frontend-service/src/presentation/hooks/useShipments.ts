import { useCallback, useEffect, useState } from 'react'
import type { Shipment, CreateShipmentPayload, ShipmentStatus } from '@domain/entities/Shipment'
import { ShipmentUseCases } from '@domain/usecases/ShipmentUseCases'
import { ShipmentRepositoryImpl } from '@data/repositories/ShipmentRepositoryImpl'

const useCases = new ShipmentUseCases(new ShipmentRepositoryImpl())

export function useShipments() {
  const [shipments, setShipments] = useState<Shipment[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchShipments = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setShipments(await useCases.listShipments())
    } catch {
      setError('Failed to load shipments')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchShipments() }, [fetchShipments])

  const createShipment = useCallback(async (payload: CreateShipmentPayload) => {
    setLoading(true)
    setError(null)
    try {
      const shipment = await useCases.createShipment(payload)
      setShipments(prev => [shipment, ...prev])
      return shipment
    } catch {
      setError('Failed to create shipment')
    } finally {
      setLoading(false)
    }
  }, [])

  const updateStatus = useCallback(async (id: string, status: ShipmentStatus) => {
    setError(null)
    try {
      const updated = await useCases.updateStatus(id, status)
      setShipments(prev => prev.map(s => s.id === id ? updated : s))
    } catch {
      setError('Failed to update shipment status')
    }
  }, [])

  return { shipments, loading, error, fetchShipments, createShipment, updateStatus }
}
