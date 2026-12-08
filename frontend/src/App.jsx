import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import AdminProducts from './pages/admin/AdminProducts';
import AdminOrders from './pages/admin/AdminOrders';
import Cart from './pages/customer/Cart';
import CustomerOrders from './pages/customer/CustomerOrders';
import Products from './pages/customer/Products';

function AppRoutes() {
  const { user } = useApp();

  return (
    <>
      {user?.type === 'guest' && <Navbar />}
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/products" element={<Products />} />
        <Route path="/cart" element={user?.type === 'guest' ? <Cart /> : <Navigate to="/" replace />} />
        <Route path="/orders" element={user?.type === 'guest' ? <CustomerOrders /> : <Navigate to="/" replace />} />
        <Route path="/admin/products" element={<AdminProducts />} />
        <Route path="/admin/orders" element={<AdminOrders />} />
        <Route path="/admin/dashboard" element={<Navigate to="/admin/products" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Toaster position="top-right" />
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}
