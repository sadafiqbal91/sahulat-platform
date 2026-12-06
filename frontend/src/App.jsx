import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import { SocketProvider } from './context/SocketContext'
import ToastViewport from './components/ToastViewport'
import AdminDashboard from './pages/AdminDashboard'
import AdminRegister from './pages/AdminRegister'
import Book from './pages/Book'
import BookingDetail from './pages/BookingDetail'
import BookingReceipt from './pages/BookingReceipt'
import CustomerDashboard from './pages/CustomerDashboard'
import Home from './pages/Home'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import ProviderDashboard from './pages/ProviderDashboard'
import Providers from './pages/Providers'
import Register from './pages/Register'

function AppRoutes() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/providers" element={<Providers />} />
        <Route path="/admin/register" element={<AdminRegister />} />
        <Route path="/bookings/:id/receipt" element={<ProtectedRoute />}><Route index element={<BookingReceipt />} /></Route>
        <Route path="/bookings/:id" element={<ProtectedRoute />}><Route index element={<BookingDetail />} /></Route>
        <Route element={<ProtectedRoute allowedRoles={['customer']} />}>
          <Route path="/book/:providerId" element={<Book />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['customer']} />}>
          <Route path="/customer" element={<CustomerDashboard />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['provider']} />}>
          <Route path="/provider" element={<ProviderDashboard />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin" element={<AdminDashboard />} />
        </Route>
        <Route path="/dashboard" element={<DashboardRedirect />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <footer className="site-footer">
        <div className="container site-footer__inner">
          <span>© {new Date().getFullYear()} Sahulat</span>
          <span>Everyday help, made easier.</span>
        </div>
      </footer>
    </>
  )
}

function DashboardRedirect() {
  return <Navigate to="/" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <AppRoutes />
          <ToastViewport />
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
