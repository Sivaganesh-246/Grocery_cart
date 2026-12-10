import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { saveCustomerCart } from '../api/api';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser]   = useState(null);   // { customerId, name, phone, type }
  const [cart, setCart]   = useState([]);     // [{ product, qty }]
  const shouldSyncCartRef = useRef(false);

  useEffect(() => {
    if (!shouldSyncCartRef.current) return;
    shouldSyncCartRef.current = false;
    if (user?.type !== 'guest' || !user?.customerId) return;

    const items = cart.map(item => ({
      productId: item.product._id,
      qty: item.qty,
    }));
    saveCustomerCart(user.customerId, items).catch(() => {});
  }, [cart, user]);

  const login  = useCallback((u) => {
    shouldSyncCartRef.current = false;
    setUser(u);
    setCart(Array.isArray(u.cart) ? u.cart : []);
    if (u.type === 'admin' && u.token) localStorage.setItem('adminToken', u.token);
    else localStorage.removeItem('adminToken');
  }, []);
  const logout = useCallback(() => {
    shouldSyncCartRef.current = false;
    setUser(null);
    setCart([]);
    localStorage.removeItem('adminToken');
  }, []);

  // Cart helpers
  const addToCart = useCallback((product) => {
    shouldSyncCartRef.current = true;
    setCart(prev => {
      const idx = prev.findIndex(c => c.product._id === product._id);
      if (idx !== -1) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], qty: updated[idx].qty + 1 };
        return updated;
      }
      return [...prev, { product, qty: 1 }];
    });
  }, []);

  const removeFromCart = useCallback((productId) => {
    shouldSyncCartRef.current = true;
    setCart(prev => prev.filter(c => c.product._id !== productId));
  }, []);

  const updateQty = useCallback((productId, qty) => {
    if (qty <= 0) { removeFromCart(productId); return; }
    shouldSyncCartRef.current = true;
    setCart(prev => prev.map(c => c.product._id === productId ? { ...c, qty } : c));
  }, [removeFromCart]);

  const clearCart = useCallback(() => {
    shouldSyncCartRef.current = true;
    setCart([]);
  }, []);

  const cartCount = cart.reduce((acc, c) => acc + c.qty, 0);
  const cartTotal = cart.reduce((acc, c) => acc + c.product.price * c.qty, 0);

  return (
    <AppContext.Provider value={{ user, login, logout, cart, cartCount, cartTotal, addToCart, removeFromCart, updateQty, clearCart }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
