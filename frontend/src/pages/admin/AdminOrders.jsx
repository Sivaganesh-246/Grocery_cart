import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getOrders, getProducts, updateAdminOrderItems, updateOrderStatus } from '../../api/api';
import { useApp } from '../../context/AppContext';
import './AdminOrders.css';

const ORDER_STATES = [
  { value: 'waiting', label: 'Waiting' },
  { value: 'collecting', label: 'Collecting' },
  { value: 'ready_to_pick', label: 'Ready to pick' },
  { value: 'collected', label: 'Collected' },
];

function normalizeStatus(status) {
  if (status === 'packing') return 'waiting';
  if (status === 'ready') return 'ready_to_pick';
  if (status === 'completed') return 'collected';
  return status;
}

export default function AdminOrders() {
  const { user, logout } = useApp();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');
  const [editingId, setEditingId] = useState('');
  const [draftItems, setDraftItems] = useState([]);
  const [productOptions, setProductOptions] = useState(null);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [savingItemsId, setSavingItemsId] = useState('');
  const [newProductId, setNewProductId] = useState('');
  const [newProductQty, setNewProductQty] = useState('1');

  useEffect(() => {
    let active = true;
    getOrders()
      .then(({ data }) => {
        if (active) setOrders(data);
      })
      .catch(error => {
        if (active) toast.error(error.response?.data?.message || 'Could not load customer orders.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  if (!user || user.type !== 'admin') return <Navigate to="/" replace />;

  async function handleStatusChange(order, status) {
    setUpdatingId(order._id);
    try {
      const { data } = await updateOrderStatus(order._id, status);
      setOrders(current => current.map(item => item._id === data._id ? data : item));
      if (status === 'collected' && editingId === order._id) cancelEditing();
      toast.success(`${data.orderId} is now ${ORDER_STATES.find(state => state.value === status)?.label || status}.`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update order status.');
    } finally {
      setUpdatingId('');
    }
  }

  async function startEditing(order) {
    setEditingId(order._id);
    setDraftItems(order.items.map(item => ({
      productId: String(item.productId),
      name: item.name,
      qty: String(item.qty),
    })));
    setNewProductId('');
    setNewProductQty('1');

    if (productOptions !== null) return;
    setLoadingProducts(true);
    try {
      const { data } = await getProducts();
      setProductOptions(data);
    } catch (error) {
      setEditingId('');
      toast.error(error.response?.data?.message || 'Could not load products for editing.');
    } finally {
      setLoadingProducts(false);
    }
  }

  function cancelEditing() {
    setEditingId('');
    setDraftItems([]);
    setNewProductId('');
    setNewProductQty('1');
  }

  function handleAddProduct() {
    const quantity = Number(newProductQty);
    const product = productOptions?.find(item => item._id === newProductId);
    if (!product || !Number.isInteger(quantity) || quantity < 1) {
      toast.error('Choose an in-stock product and enter a whole-number quantity.');
      return;
    }
    setDraftItems(current => [...current, {
      productId: product._id,
      name: product.name,
      qty: String(quantity),
    }]);
    setNewProductId('');
    setNewProductQty('1');
  }

  async function saveOrderItems(order) {
    if (draftItems.length === 0) {
      toast.error('An order must contain at least one product.');
      return;
    }
    const items = draftItems.map(item => ({ productId: item.productId, qty: Number(item.qty) }));
    if (items.some(item => !Number.isInteger(item.qty) || item.qty < 1)) {
      toast.error('Product quantities must be whole numbers greater than zero.');
      return;
    }

    setSavingItemsId(order._id);
    try {
      const { data } = await updateAdminOrderItems(order._id, items);
      setOrders(current => current.map(item => item._id === data._id ? data : item));
      cancelEditing();
      toast.success(`${data.orderId} products updated.`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update ordered products.');
    } finally {
      setSavingItemsId('');
    }
  }

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <main className="admin-orders-page">
      <header className="admin-products-header">
        <div>
          <p className="admin-eyebrow">FreshMart administration</p>
          <h1>Customer orders</h1>
          <p className="admin-products-subtitle">Review each customer’s cart and update its preparation status.</p>
        </div>
        <div className="admin-header-actions">
          <button className="btn btn-outline btn-sm" onClick={() => navigate('/admin/products')}>Products</button>
          <button className="btn btn-outline btn-sm" onClick={handleLogout}>Log out</button>
        </div>
      </header>

      {loading ? (
        <div className="spinner-wrap"><div className="spinner" /><p>Loading orders…</p></div>
      ) : orders.length === 0 ? (
        <div className="empty-state"><div className="empty-icon">📦</div><h3>No customer orders yet</h3></div>
      ) : (
        <section className="admin-orders-list" aria-label="Customer orders">
          {orders.map(order => (
            <article className="admin-order-card" key={order._id}>
              {(() => {
                const isEditing = editingId === order._id;
                const isCollected = ['collected', 'completed'].includes(order.status);
                const availableToAdd = (productOptions || []).filter(product =>
                  product.availability !== 'unavailable' &&
                  product.stock > 0 &&
                  !draftItems.some(item => item.productId === product._id),
                );
                const orderItems = isEditing ? draftItems : order.items;
                const total = isEditing
                  ? draftItems.reduce((sum, item) => {
                    const product = productOptions?.find(option => option._id === item.productId);
                    const oldItem = order.items.find(existing => String(existing.productId) === item.productId);
                    return sum + (product?.price ?? oldItem?.price ?? 0) * Number(item.qty || 0);
                  }, 0)
                  : order.total;

                return (
                  <>
              <header className="admin-order-heading">
                <div>
                  <p className="admin-eyebrow">Order {order.orderId}</p>
                  <h2>{order.customer.name}</h2>
                  {order.customer.customerId && <p className="admin-order-phone">Customer ID: {order.customer.customerId}</p>}
                  {order.customer.phone && <p className="admin-order-phone">{order.customer.phone}</p>}
                  <p className="admin-order-date">{new Date(order.createdAt).toLocaleString()}</p>
                </div>
                <label className="admin-order-status">
                  <span>Status</span>
                  <select
                    className="input-field"
                    value={normalizeStatus(order.status)}
                    disabled={updatingId === order._id || savingItemsId === order._id}
                    onChange={event => handleStatusChange(order, event.target.value)}
                  >
                    {ORDER_STATES.map(state => <option key={state.value} value={state.value}>{state.label}</option>)}
                  </select>
                </label>
              </header>

              <div className="admin-order-items">
                {orderItems.map((item, index) => (
                  <div className="admin-order-item" key={`${item.productId}-${index}`}>
                    <span>{item.emoji || '🛒'} {item.name || productOptions?.find(product => product._id === item.productId)?.name}</span>
                    {isEditing ? (
                      <input
                        className="input-field admin-order-quantity"
                        type="number"
                        min="1"
                        step="1"
                        aria-label={`Quantity for ${item.name}`}
                        value={item.qty}
                        disabled={savingItemsId === order._id}
                        onChange={event => setDraftItems(current => current.map((draft, draftIndex) =>
                          draftIndex === index ? { ...draft, qty: event.target.value } : draft,
                        ))}
                      />
                    ) : (
                      <span>× {item.qty}</span>
                    )}
                    <strong>
                      ₹{(
                        (isEditing
                          ? productOptions?.find(product => product._id === item.productId)?.price ??
                            order.items.find(existing => String(existing.productId) === String(item.productId))?.price ?? 0
                          : item.price) * Number(item.qty)
                      ).toFixed(2)}
                    </strong>
                    {isEditing && (
                      <button
                        className="btn btn-outline btn-sm admin-order-remove"
                        type="button"
                        disabled={savingItemsId === order._id}
                        onClick={() => setDraftItems(current => current.filter((_, draftIndex) => draftIndex !== index))}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {isEditing && (
                <div className="admin-order-editor">
                  <h3>Edit ordered products</h3>
                  {loadingProducts ? (
                    <p className="admin-order-editor-hint">Loading products…</p>
                  ) : (
                    <>
                      {availableToAdd.length > 0 ? (
                        <div className="admin-order-add-product">
                          <select
                            className="input-field"
                            aria-label="Product to add"
                            value={newProductId}
                            disabled={savingItemsId === order._id}
                            onChange={event => setNewProductId(event.target.value)}
                          >
                            <option value="">Select a product to add</option>
                            {availableToAdd.map(product => (
                              <option key={product._id} value={product._id}>
                                {product.name} — ₹{product.price.toFixed(2)} (stock: {product.stock})
                              </option>
                            ))}
                          </select>
                          <input
                            className="input-field admin-order-quantity"
                            type="number"
                            min="1"
                            step="1"
                            aria-label="Quantity to add"
                            value={newProductQty}
                            disabled={savingItemsId === order._id}
                            onChange={event => setNewProductQty(event.target.value)}
                          />
                          <button
                            className="btn btn-outline btn-sm"
                            type="button"
                            disabled={savingItemsId === order._id}
                            onClick={handleAddProduct}
                          >
                            Add product
                          </button>
                        </div>
                      ) : (
                        <p className="admin-order-editor-hint">No other in-stock products are available to add.</p>
                      )}
                      <p className="admin-order-editor-hint">Inventory updates when you save. Items can only be changed before collection.</p>
                    </>
                  )}
                </div>
              )}

              <footer className="admin-order-total">
                <span>{orderItems.length} product{orderItems.length === 1 ? '' : 's'}</span>
                <strong>Total ₹{total.toFixed(2)}</strong>
                <div className="admin-order-actions">
                  {isEditing ? (
                    <>
                      <button
                        className="btn btn-outline btn-sm"
                        type="button"
                        disabled={savingItemsId === order._id}
                        onClick={cancelEditing}
                      >
                        Cancel
                      </button>
                      <button
                        className="btn btn-primary btn-sm"
                        type="button"
                        disabled={savingItemsId === order._id || loadingProducts}
                        onClick={() => saveOrderItems(order)}
                      >
                        {savingItemsId === order._id ? 'Saving…' : 'Save products'}
                      </button>
                    </>
                  ) : !isCollected ? (
                    <button
                      className="btn btn-outline btn-sm"
                      type="button"
                      disabled={loadingProducts || updatingId === order._id}
                      onClick={() => startEditing(order)}
                    >
                      {loadingProducts && editingId === order._id ? 'Loading products…' : 'Edit products'}
                    </button>
                  ) : null}
                </div>
              </footer>
                  </>
                );
              })()}
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
