export interface InventoryItem {
  productId: string
  productName: string
  sku: string
  available: number
  reserved: number
  total: number
  unit: string
  reorderLevel: number
  lastUpdated: string
}

export interface ReserveStockPayload {
  productId: string
  quantity: number
  orderId: string
}

export interface UpdateStockPayload {
  productId: string
  quantity: number
  operation: 'ADD' | 'SUBTRACT' | 'SET'
}
