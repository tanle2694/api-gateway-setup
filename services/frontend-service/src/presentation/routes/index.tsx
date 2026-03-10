import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { LoginPage }          from '../pages/LoginPage'
import { DashboardPage }      from '../pages/DashboardPage'
import { OrdersPage }         from '../pages/OrdersPage'
import { PurchaseOrdersPage } from '../pages/PurchaseOrdersPage'
import { InventoryPage }      from '../pages/InventoryPage'
import { PaymentsPage }       from '../pages/PaymentsPage'
import { ShipmentsPage }      from '../pages/ShipmentsPage'
import { ProtectedRoute }     from '../components/ProtectedRoute'

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route path="/" element={
          <ProtectedRoute><DashboardPage /></ProtectedRoute>
        } />
        <Route path="/orders" element={
          <ProtectedRoute><OrdersPage /></ProtectedRoute>
        } />
        <Route path="/purchase-orders" element={
          <ProtectedRoute><PurchaseOrdersPage /></ProtectedRoute>
        } />
        <Route path="/inventory" element={
          <ProtectedRoute><InventoryPage /></ProtectedRoute>
        } />
        <Route path="/payments" element={
          <ProtectedRoute><PaymentsPage /></ProtectedRoute>
        } />
        <Route path="/shipments" element={
          <ProtectedRoute><ShipmentsPage /></ProtectedRoute>
        } />
      </Routes>
    </BrowserRouter>
  )
}
