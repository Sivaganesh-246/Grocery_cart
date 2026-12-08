import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { placeOrder } from '../../api/api';
import toast from 'react-hot-toast';
import './Cart.css';

export default function Cart() {
  const { user, cart, cartTotal, updateQty, removeFromCart, clearCart } = useApp();
  const navigate  = useNavigate();
  const [placing, setPlacing] = useState(false);
  const [lastOrderId, setLastOrderId] = useState(null);

  async function handlePlaceOrder() {
    if (cart.length === 0) { toast.error('Your cart is empty!'); return; }
    if (!user?.customerId) { toast.error('Please sign in again before placing your order.'); return; }
    setPlacing(true);
    try {
      const items = cart.map(c => ({
        productId: c.product._id,
        name:      c.product.name,
        emoji:     c.product.emoji,
        price:     c.product.price,
        unit:      c.product.unit,
        qty:       c.qty,
      }));
      const res = await placeOrder({
        customer: { customerId: user.customerId },
        items,
        total: cartTotal,
      });
      try {
        localStorage.setItem(`orderEditToken:${res.data._id}`, res.data.editToken);
      } catch {
        toast.error('Order placed, but this browser could not save order-edit access. Contact the shop for changes.');
      }
      setLastOrderId(res.data.orderId);
      clearCart();
      toast.success(`Order ${res.data.orderId} placed! 🎉`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not reach the server. Please try again.');
    } finally {
      setPlacing(false);
    }
  }

  if (lastOrderId) {
    return (
      <div className="cart-success">
        <div className="success-icon" style={{animation:'bounce 0.6s ease'}}>🎉</div>
        <h2>Order Placed!</h2>
        <p>Your order has been placed successfully.<br/>Please pick it up once it's ready.</p>
        <div className="order-id-box">Order ID: <strong>{lastOrderId}</strong></div>
        <div style={{display:'flex',gap:'1rem',justifyContent:'center',flexWrap:'wrap'}}>
          <button className="btn btn-primary" onClick={() => navigate('/orders')}>Track My Order</button>
          <button className="btn btn-outline" onClick={() => navigate('/products')}>Continue Shopping</button>
        </div>
      </div>
    );
  }

  return (
    <div className="section-content">
      <div className="section-header">
        <h2 className="section-title">🛒 Shopping Cart</h2>
        <p className="section-subtitle">Customer: <strong>{user?.name}</strong></p>
      </div>

      {cart.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🛒</div>
          <h3>Your cart is empty</h3>
          <p>Add some fresh products to get started!</p>
          <button className="btn btn-primary" style={{marginTop:'1.5rem'}} onClick={() => navigate('/products')}>Browse Products</button>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            {cart.map(({ product, qty }) => (
              <div className="cart-item animate-fadeup" key={product._id}>
                <div className="cart-emoji">{product.emoji}</div>
                <div className="cart-item-info">
                  <div className="cart-item-name">{product.name}</div>
                  <div className="cart-item-price">₹{product.price.toFixed(2)} / {product.unit}</div>
                </div>
                <div className="cart-controls">
                  <div className="cart-qty">
                    <button className="qty-btn2" onClick={() => updateQty(product._id, qty - 1)}>−</button>
                    <span className="qty-num">{qty}</span>
                    <button className="qty-btn2" onClick={() => updateQty(product._id, qty + 1)}>+</button>
                  </div>
                  <div className="cart-item-total">₹{(product.price * qty).toFixed(2)}</div>
                  <button className="remove-btn" onClick={() => removeFromCart(product._id)} title="Remove">×</button>
                </div>
              </div>
            ))}
          </div>

          <div className="cart-summary-card">
            <h3>Order Summary</h3>
            <div className="sum-row"><span>Subtotal</span><span>₹{cartTotal.toFixed(2)}</span></div>
            <div className="sum-row"><span>Delivery</span><span style={{color:'var(--success)'}}>FREE</span></div>
            <div className="sum-row total-row"><span>Total</span><span>₹{cartTotal.toFixed(2)}</span></div>
            <div className="payment-badge">💵 Cash on Pickup</div>
            <button className="btn btn-primary btn-full" onClick={handlePlaceOrder} disabled={placing}>
              {placing ? 'Placing...' : 'Place Order'}
            </button>
            <button className="btn btn-outline btn-full" style={{marginTop:'0.5rem'}} onClick={clearCart}>Clear Cart</button>
          </div>
        </div>
      )}
    </div>
  );
}
