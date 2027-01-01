import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import './index.css'
import { AuthProvider, useAuth } from './lib/auth'
import { CartProvider } from './lib/cart'
import Shell from './components/Shell'
import Auth from './pages/Auth'
import Home from './pages/Home'
import Pharmacy from './pages/Pharmacy'
import ProductDetail from './pages/ProductDetail'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Addresses from './pages/Addresses'
import { OrderDetail, OrderList } from './pages/Orders'
import Booking from './pages/Booking'
import { ArticleDetail, ArticleList } from './pages/Encyclopedia'
import Consult from './pages/Consult'
import ConsultRoom from './pages/ConsultRoom'
import Profile from './pages/Profile'

function RequireAuth({ children }) {
  const { session, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <p className="p-10 text-center text-on-surface-variant">Memuat…</p>
  if (!session) return <Navigate to={`/masuk?next=${encodeURIComponent(loc.pathname)}`} replace />
  return children
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route path="/masuk" element={<Auth />} />
            <Route element={<Shell />}>
              <Route index element={<Home />} />
              <Route path="konsultasi" element={<Consult />} />
              <Route path="booking" element={<Booking />} />
              <Route path="apotek" element={<Pharmacy />} />
              <Route path="apotek/:id" element={<ProductDetail />} />
              <Route path="ensiklopedia" element={<ArticleList />} />
              <Route path="ensiklopedia/:slug" element={<ArticleDetail />} />
              <Route path="pesanan" element={<RequireAuth><OrderList /></RequireAuth>} />
              <Route path="pesanan/:id" element={<RequireAuth><OrderDetail /></RequireAuth>} />
              <Route path="profil" element={<RequireAuth><Profile /></RequireAuth>} />
              <Route path="alamat" element={<RequireAuth><Addresses /></RequireAuth>} />
            </Route>
            <Route path="/keranjang" element={<Cart />} />
            <Route path="/checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
            <Route path="/konsultasi/:id" element={<RequireAuth><ConsultRoom /></RequireAuth>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
)
