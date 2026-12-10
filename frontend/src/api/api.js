import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const api = axios.create({ baseURL: API_BASE_URL });

api.interceptors.request.use(config => {
  const token = localStorage.getItem('adminToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const adminLogin = (username, password) => api.post('/admin/login', { username, password });
export const identifyCustomer = (name, phone) => api.post('/customers/identify', { name, phone });
export const saveCustomerCart = (customerId, items) => api.put(`/customers/${encodeURIComponent(customerId)}/cart`, { items });

// ── Products ──────────────────────────────────────────────
export const getProducts  = (params) => api.get('/products', { params });
export const getProductCategories = () => api.get('/products/categories');
export const getProduct   = (id)     => api.get(`/products/${id}`);
export const getProductImageUrl = (id) => `${API_BASE_URL}/products/${encodeURIComponent(id)}/image`;
export const createProduct= (data)   => api.post('/products', data);
export const updateProduct= (id,data)=> api.put(`/products/${id}`, data);
export const deleteProduct= (id)     => api.delete(`/products/${id}`);

// ── Orders ────────────────────────────────────────────────
export const getOrders         = (params)     => api.get('/orders', { params });
export const getCustomerOrders = (customerId) => api.get(`/orders/customer/${encodeURIComponent(customerId)}`);
export const placeOrder        = (data)       => api.post('/orders', data);
export const updateCustomerOrder = (id, items, editToken) => api.patch(
  `/orders/${id}/customer-items`,
  { items },
  { headers: { 'X-Order-Edit-Token': editToken } },
);
export const updateAdminOrderItems = (id, items) => api.patch(`/orders/${id}/admin-items`, { items });
export const updateOrderStatus = (id, status) => api.patch(`/orders/${id}/status`, { status });
export const getOrderStats     = ()           => api.get('/orders/admin/stats');
export const getReports        = ()           => api.get('/orders/admin/reports');

// ── Reviews ───────────────────────────────────────────────
export const getReviews    = ()     => api.get('/reviews');
export const getReviewStats= ()     => api.get('/reviews/stats');
export const postReview    = (data) => api.post('/reviews', data);
export const deleteReview  = (id)   => api.delete(`/reviews/${id}`);
