import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getCustomerOrders, getProducts, updateCustomerOrder } from '../../api/api';
import { useApp } from '../../context/AppContext';
import './CustomerOrders.css';

function statusLabel(status) {
  if (status === 'waiting' || status === 'packing') return 'Waiting';
  if (status === 'collecting') return 'Collecting';
  if (status === 'ready_to_pick' || status === 'ready') return 'Ready to pick';
  if (status === 'collected') return 'Collected';
  return 'Completed';
}

function OrderCard({ order, products, onUpdate, onRefresh }) {
  const [editToken] = useState(() => localStorage.getItem(`orderEditToken:${order._id}`) || '');
  const [draftItems, setDraftItems] = useState(() => order.items.map(item => ({ ...item })));
  const [newProductId, setNewProductId] = useState('');
  const [saving, setSaving] = useState(false);
  const canEdit = ['waiting', 'collecting', 'ready_to_pick', 'packing', 'ready'].includes(order.status) && Boolean(editToken);
  const draftTotal = draftItems.reduce((sum, item) => sum + item.price * item.qty, 0);

  function changeQuantity(productId, quantity) {
    const qty = Math.max(1, Number(quantity) || 1);
    setDraftItems(items => items.map(item =>
      String(item.productId) === String(productId) ? { ...item, qty } : item,
    ));
  }

  function removeItem(productId) {
    setDraftItems(items => items.filter(item => String(item.productId) !== String(productId)));
  }

  function addProduct() {
    const product = products.find(item => item._id === newProductId);
    if (!product) return;
    setDraftItems(items => {
      const existing = items.find(item => String(item.productId) === product._id);
      if (existing) {
        return items.map(item => String(item.productId) === product._id ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...items, {
        productId: product._id,
        name: product.name,
        emoji: product.emoji,
        price: product.price,
        unit: product.unit,
        category: product.category,
        qty: 1,
      }];
    });
    setNewProductId('');
  }

  async function saveChanges() {
    if (draftItems.length === 0) {
      toast.error('An order must contain at least one product.');
      return;
    }

    setSaving(true);
    try {
      const { data } = await updateCustomerOrder(
        order._id,
        draftItems.map(item => ({ productId: item.productId, qty: item.qty })),
        editToken,
      );
      setDraftItems(data.items);
      onUpdate(data);
      toast.success('Your order has been updated.');
    } catch (error) {
      const status = error.response?.status;
      toast.error(error.response?.data?.message || 'Could not update this order.');
      if (status === 409) void onRefresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="customer-order-card">
      <header className="customer-order-heading">
        <div>
          <h2>Order {order.orderId}</h2>
          <p>{new Date(order.createdAt).toLocaleString()}</p>
        </div>
        <span className={`order-status order-status-${order.status}`}>{statusLabel(order.status)}</span>
      </header>

      <div className="customer-order-items">
        {draftItems.map(item => (
          <div className="customer-order-item" key={String(item.productId)}>
            <span>{item.emoji || '🛒'} {item.name}</span>
            <span className="customer-order-item-price">₹{Number(item.price).toFixed(2)} / {item.unit}</span>
            {canEdit ? (
              <div className="customer-order-item-controls">
                <input
                  aria-label={`Quantity of ${item.name}`}
                  type="number"
                  min="1"
                  step="1"
                  value={item.qty}
                  onChange={event => changeQuantity(item.productId, event.target.value)}
                />
                <button className="remove-btn" type="button" onClick={() => removeItem(item.productId)} aria-label={`Remove ${item.name}`}>×</button>
              </div>
            ) : (
              <strong>× {item.qty}</strong>
            )}
          </div>
        ))}
      </div>

      <div className="customer-order-total">
        <span>Total</span>
        <strong>₹{(canEdit ? draftTotal : order.total).toFixed(2)}</strong>
      </div>

      {canEdit ? (
        <div className="customer-order-edit">
          <div className="customer-order-add-row">
            <select className="input-field" value={newProductId} onChange={event => setNewProductId(event.target.value)}>
              <option value="">Add a product…</option>
              {products.filter(product => product.availability !== 'unavailable').map(product => (
                <option key={product._id} value={product._id}>{product.name} — ₹{product.price.toFixed(2)}</option>
              ))}
            </select>
            <button type="button" className="btn btn-outline" onClick={addProduct} disabled={!newProductId}>Add</button>
          </div>
          <button type="button" className="btn btn-primary" onClick={saveChanges} disabled={saving}>
            {saving ? 'Saving…' : 'Save cart changes'}
          </button>
        </div>
      ) : (
        <p className="order-contact-message">To modify this order, please contact the shop directly.</p>
      )}
    </article>
  );
}

export default function CustomerOrders() {
  const { user } = useApp();
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.name || user.type !== 'guest') return undefined;
    let active = true;
    Promise.all([getCustomerOrders(user.customerId), getProducts()])
      .then(([ordersResponse, productsResponse]) => {
        if (!active) return;
        setOrders(ordersResponse.data);
        setProducts(productsResponse.data);
      })
      .catch(() => {
        if (active) toast.error('Could not load your orders.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [user]);

  if (!user || user.type !== 'guest') return <Navigate to="/" replace />;

  async function refreshOrders() {
    try {
      const response = await getCustomerOrders(user.customerId);
      setOrders(response.data);
    } catch {
      toast.error('Could not refresh order status.');
    }
  }

  function updateOrder(updated) {
    setOrders(current => current.map(order => order._id === updated._id ? updated : order));
  }

  return (
    <main className="customer-orders-page">
      <header className="customer-orders-header">
        <div>
          <p className="admin-eyebrow">Order tracking</p>
          <h1>Your orders</h1>
          <p className="admin-products-subtitle">Customer ID: <strong>{user.customerId}</strong></p>
          <p className="admin-products-subtitle">You can edit your order until it has been collected.</p>
        </div>
        <button className="btn btn-outline btn-sm" onClick={refreshOrders}>Refresh status</button>
      </header>

      {loading ? (
        <div className="spinner-wrap"><div className="spinner" /><p>Loading orders…</p></div>
      ) : orders.length === 0 ? (
        <div className="empty-state"><div className="empty-icon">📦</div><h3>No orders yet</h3></div>
      ) : (
        <div className="customer-orders-list">
          {orders.map(order => (
            <OrderCard
              key={order._id}
              order={order}
              products={products}
              onUpdate={updateOrder}
              onRefresh={refreshOrders}
            />
          ))}
        </div>
      )}
    </main>
  );
}
