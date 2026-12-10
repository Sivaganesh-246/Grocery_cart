import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { adminLogin, identifyCustomer } from '../api/api';
import toast from 'react-hot-toast';
import './Login.css';

export default function Login() {
  const { login } = useApp();
  const navigate  = useNavigate();
  const [guestName,  setGuestName]  = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [adminUser,  setAdminUser]  = useState('');
  const [adminPass,  setAdminPass]  = useState('');
  const [adminLoading, setAdminLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);

  async function handleGuest(e) {
    e.preventDefault();
    if (!guestName.trim()) { toast.error('Please enter your name'); return; }
    if (!guestPhone.trim()) { toast.error('Please enter your phone number to find your customer ID'); return; }
    setGuestLoading(true);
    try {
      const { data } = await identifyCustomer(guestName.trim(), guestPhone.trim());
      login({
        customerId: data.customerId,
        name: data.name,
        phone: data.phone,
        type: 'guest',
        cart: data.cart || [],
      });
      const restoredCount = Array.isArray(data.cart) ? data.cart.length : 0;
      toast.success(
        data.returning
          ? restoredCount > 0
            ? `Welcome back, ${data.name}! Restored ${restoredCount} saved cart item${restoredCount === 1 ? '' : 's'}.`
            : `Welcome back, ${data.name}! Signed in with your saved profile (${data.customerId}).`
          : `Welcome, ${data.name}! Your profile is saved (${data.customerId}).`,
      );
      navigate('/products');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not create or find your customer profile.');
    } finally {
      setGuestLoading(false);
    }
  }

  async function handleAdmin(e) {
    e.preventDefault();
    setAdminLoading(true);
    try {
      const { data } = await adminLogin(adminUser, adminPass);
      login({ name: data.name, type: 'admin', token: data.token });
      toast.success('Welcome back, Admin! 🔑');
      navigate('/admin/products');
      setAdminPass('');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Admin sign-in failed.');
      setAdminPass('');
    } finally {
      setAdminLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-bg" />

      <div className="login-container">
        {/* Brand */}
        <div className="login-brand animate-fadeup">
          <div className="brand-icon">🛒</div>
          <h1 className="brand-name">FreshMart</h1>
          <p className="brand-tagline">Farm to your doorstep, fresher than ever</p>
        </div>

        {/* Cards */}
        <div className="login-cards">
          {/* Guest */}
          <form className="login-card guest-card animate-fadeup" onSubmit={handleGuest}>
            <div className="card-icon">👤</div>
            <h2>Customer Login</h2>
            <p>Sign in with your name and contact number — your profile is saved so you can sign back in later.</p>
            <input
              className="input-field"
              type="text"
              placeholder="Enter your name *"
              value={guestName}
              onChange={e => setGuestName(e.target.value)}
              autoFocus
            />
            <input
              className="input-field"
              type="tel"
              placeholder="Contact number with country code *"
              value={guestPhone}
              onChange={e => setGuestPhone(e.target.value)}
              required
            />
            <button className="btn btn-primary btn-full" type="submit" disabled={guestLoading}>
              {guestLoading ? 'Signing in…' : 'Continue'}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </button>
          </form>

          {/* Admin */}
          <form className="login-card admin-card animate-fadeup" onSubmit={handleAdmin}>
            <div className="card-icon">🔑</div>
            <h2>Admin Portal</h2>
            <p>Manage products, orders, inventory and view analytics</p>
            <input
              className="input-field"
              type="text"
              placeholder="Admin username"
              value={adminUser}
              onChange={e => setAdminUser(e.target.value)}
            />
            <input
              className="input-field"
              type="password"
              placeholder="Password"
              value={adminPass}
              onChange={e => setAdminPass(e.target.value)}
            />
            <button className="btn btn-admin btn-full" type="submit" disabled={adminLoading}>
              {adminLoading ? 'Signing in…' : 'Admin Login'}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
            </button>
            <p className="hint-text">Use the admin credentials configured on the server.</p>
          </form>
        </div>
      </div>
    </div>
  );
}
