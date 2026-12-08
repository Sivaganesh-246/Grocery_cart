import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import toast from 'react-hot-toast';
import './Navbar.css';

export default function Navbar() {
  const { user, logout, cartCount } = useApp();
  const location = useLocation();
  const navigate  = useNavigate();

  function handleLogout() {
    logout();
    toast.success('Logged out successfully');
    navigate('/');
  }

  if (!user) return null;

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <span>🛒</span>
        <span className="nav-title">FreshMart</span>
      </div>

      {user.type === 'guest' && (
        <div className="nav-links">
          <NavLink to="/products" label="🥦 Products" active={location.pathname === '/products'} />
          <NavLink to="/cart"     label="🛒 Cart"     active={location.pathname === '/cart'}>
            {cartCount > 0 && <span className="nav-badge">{cartCount}</span>}
          </NavLink>
          <NavLink to="/orders"   label="📦 My Orders" active={location.pathname === '/orders'} />
        </div>
      )}

      {user.type === 'admin' && (
        <div className="nav-links">
          <NavLink to="/admin/products"  label="🥦 Products"  active={location.pathname.includes('products')} />
          <NavLink to="/admin/orders"    label="📦 Orders"    active={location.pathname.includes('orders')} />
        </div>
      )}

      <div className="nav-end">
        <span className="welcome-text">Welcome, {user.name}</span>
        <button className="btn-logout" onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  );
}

function NavLink({ to, label, active, children }) {
  return (
    <Link to={to} className={`nav-btn ${active ? 'active' : ''}`}>
      {label}
      {children}
    </Link>
  );
}
