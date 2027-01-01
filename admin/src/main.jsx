import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './index.css'
import { AuthProvider, useAuth } from './lib/auth'
import Layout from './components/Layout'
import Login from './pages/Login'
import Products from './pages/Products'
import Booking from './pages/Booking'
import Overview from './pages/Overview'
import Chat from './pages/Chat'
import Settings from './pages/Settings'

function Protected({ children }) {
  const { session, isAdmin, loading, profile } = useAuth()
  if (loading || (session && !profile)) return <div className="grid min-h-screen place-items-center text-on-surface-variant">Memuat…</div>
  if (!session || !isAdmin) return <Navigate to="/login" replace />
  return children
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<Protected><Layout /></Protected>}>
            <Route index element={<Overview />} />
            <Route path="chat" element={<Chat />} />
            <Route path="booking" element={<Booking />} />
            <Route path="produk" element={<Products />} />
            <Route path="pengaturan" element={<Settings />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
)
