import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import { getProductCategories, getProductImageUrl, getProducts } from '../../api/api';
import toast from 'react-hot-toast';
import './Products.css';

const DEFAULT_CATEGORIES = [
  { key:'all',        label:'🌟 All' },
  { key:'vegetables', label:'🥦 Vegetables' },
  { key:'fruits',     label:'🍎 Fruits' },
  { key:'dairy',      label:'🥛 Dairy' },
  { key:'bakery',     label:'🍞 Bakery' },
  { key:'pantry',     label:'🥫 Pantry' },
  { key:'beverages',  label:'🧃 Beverages' },
];
const DEFAULT_CATEGORY_KEYS = new Set(DEFAULT_CATEGORIES.map(c => c.key));

function formatCustomCategory(key) {
  const title = key
    .split(/\s+/)
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
  return `🏷️ ${title}`;
}

function avLabel(av) {
  return av === 'available' ? 'In Stock' : av === 'limited' ? 'Limited' : 'Out of Stock';
}

export default function Products() {
  const { cart, addToCart, updateQty } = useApp();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [loading,  setLoading]  = useState(true);
  const [category, setCategory] = useState('all');
  const [search,   setSearch]   = useState('');

  useEffect(() => {
    let active = true;
    getProductCategories()
      .then(({ data }) => {
        if (!active || !Array.isArray(data)) return;
        const custom = data
          .map(item => String(item || '').trim().toLowerCase())
          .filter(item => item && !DEFAULT_CATEGORY_KEYS.has(item))
          .map(key => ({ key, label: formatCustomCategory(key) }));
        setCategories([...DEFAULT_CATEGORIES, ...custom]);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (category !== 'all') params.category = category;
      if (search.trim())      params.search   = search.trim();
      const res = await getProducts(params);
      setProducts(res.data);
    } catch {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [category, search]);

  useEffect(() => {
    const t = setTimeout(fetchProducts, 300);
    return () => clearTimeout(t);
  }, [fetchProducts]);

  function getCartQty(productId) {
    const item = cart.find(c => c.product._id === productId);
    return item ? item.qty : 0;
  }

  return (
    <div className="products-page">
      {/* Hero */}
      <div className="products-hero">
        <div className="hero-content">
          <h1 className="hero-title">Fresh Groceries<br /><span className="hero-highlight">Delivered with Care</span></h1>
          <p className="hero-sub">Handpicked quality products at the best prices</p>
          <div className="search-bar">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="section-content">
        {/* Category filters */}
        <div className="cat-filters">
          {categories.map(c => (
            <button
              key={c.key}
              className={`cat-btn ${category === c.key ? 'active' : ''}`}
              onClick={() => setCategory(c.key)}
            >{c.label}</button>
          ))}
        </div>

        {/* Grid */}
        {loading ? (
          <div className="spinner-wrap"><div className="spinner" /><p>Loading products…</p></div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🔍</div>
            <h3>No products found</h3>
            <p>Try a different search or category</p>
          </div>
        ) : (
          <div className="products-grid">
            {products.map(p => {
              const qty         = getCartQty(p._id);
              const unavailable = p.availability === 'unavailable';
              return (
                <div className="product-card animate-fadeup" key={p._id}>
                  <div className="product-img">
                    {p.imageContentType ? (
                      <img className="product-photo" src={getProductImageUrl(p._id)} alt={p.name} />
                    ) : (
                      <span className="prod-emoji">{p.emoji}</span>
                    )}
                    <span className={`badge badge-${p.availability}`}>{avLabel(p.availability)}</span>
                  </div>
                  <div className="product-info">
                    <div className="prod-name">{p.name}</div>
                    <div className="prod-desc">{p.description}</div>
                    <div className="prod-price-row">
                      <div>
                        <div className="prod-price">₹{p.price.toFixed(2)}</div>
                        <div className="prod-unit">per {p.unit}</div>
                      </div>
                    </div>
                    <div className="prod-actions">
                      {unavailable ? (
                        <button className="btn btn-outline btn-sm btn-full" disabled>Out of Stock</button>
                      ) : qty === 0 ? (
                        <button className="btn btn-primary btn-sm btn-full" onClick={() => { addToCart(p); toast.success(`${p.emoji} Added to cart!`); }}>
                          + Add to Cart
                        </button>
                      ) : (
                        <div className="qty-control">
                          <button className="qty-btn" onClick={() => updateQty(p._id, qty - 1)}>−</button>
                          <span className="qty-val">{qty}</span>
                          <button className="qty-btn" onClick={() => updateQty(p._id, qty + 1)}>+</button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
