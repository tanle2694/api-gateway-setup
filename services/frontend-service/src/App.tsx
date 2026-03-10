// AuthProvider wraps the entire app to make auth state (token, login, logout)
// available to all components via useAuthContext().
// AppRouter handles route-level rendering and guards (ProtectedRoute).
import { AuthProvider } from './presentation/context/AuthContext'
import { AppRouter } from './presentation/routes'

function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  )
}

export default App
