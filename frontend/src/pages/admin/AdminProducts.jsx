import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { createProduct, deleteProduct, getProductImageUrl, getProducts, updateProduct } from '../../api/api';
import { useApp } from '../../context/AppContext';
import './AdminProducts.css';

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const DEFAULT_CATEGORIES = ['vegetables', 'fruits', 'dairy', 'bakery', 'pantry', 'beverages'];
const CUSTOM_CATEGORY_OPTION = '__custom__';
const NEW_PRODUCT = {
  name: '',
  category: 'vegetables',
  customCategory: '',
  price: '',
  unit: 'kg',
  stock: 0,
  availability: 'available',
  emoji: '🛒',
  description: '',
};

function formatCategoryLabel(category) {
  return String(category || '')
    .split(/\s+/)
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });
}

export default function AdminProducts() {
  const { user, logout } = useApp();
  const navigate = useNavigate();
  const fileInput = useRef(null);
  const [products, setProducts] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [formValues, setFormValues] = useState(null);
  const [imageData, setImageData] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const categoryOptions = Array.from(new Set([
    ...DEFAULT_CATEGORIES,
    ...products.map(product => String(product.category || '').trim().toLowerCase()).filter(Boolean),
  ]));

  const selectedProduct = products.find(product => product._id === selectedId);
  const productForm = isCreating
    ? formValues || NEW_PRODUCT
    : selectedProduct && formValues?.productId === selectedId
      ? formValues
      : selectedProduct
        ? {
          productId: selectedId,
          name: selectedProduct.name,
          category: selectedProduct.category || 'vegetables',
          customCategory: '',
          price: selectedProduct.price,
          stock: selectedProduct.stock,
          availability: selectedProduct.availability,
          description: selectedProduct.description || '',
        }
        : null;

  useEffect(() => {
    let active = true;
    getProducts()
      .then(({ data }) => {
        if (!active) return;
        setProducts(data);
        setSelectedId(current => data.some(product => product._id === current) ? current : data[0]?._id || '');
      })
      .catch(() => {
        if (active) toast.error('Failed to load products.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  if (!user || user.type !== 'admin') return <Navigate to="/" replace />;

  function handleLogout() {
    logout();
    navigate('/');
  }

  async function handleImageChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!IMAGE_TYPES.includes(file.type)) {
      toast.error('Choose a JPEG, PNG, or WebP image.');
      event.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      toast.error('Image must be 5 MB or smaller.');
      event.target.value = '';
      return;
    }

    try {
      setImageData(await readImage(file));
    } catch (error) {
      toast.error(error.message);
      event.target.value = '';
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!productForm) return;

    const name = productForm.name.trim();
    if (!name) {
      toast.error('Product name is required.');
      return;
    }

    const priceValue = Number(productForm.price);
    if (String(productForm.price).trim() === '' || !Number.isFinite(priceValue) || priceValue < 0) {
      toast.error('Price must be a number greater than or equal to zero.');
      return;
    }

    const stockValue = Number(productForm?.stock);
    if (!Number.isInteger(stockValue) || stockValue < 0) {
      toast.error('Stock must be a whole number greater than or equal to zero.');
      return;
    }

    const resolvedCategory = (
      productForm.category === CUSTOM_CATEGORY_OPTION
        ? productForm.customCategory
        : productForm.category
    ).trim().toLowerCase();
    if (!resolvedCategory) {
      toast.error('Category is required.');
      return;
    }

    setSaving(true);
    try {
      const fields = {
        name,
        category: resolvedCategory,
        price: priceValue,
        unit: productForm.unit,
        stock: stockValue,
        availability: productForm.availability,
        emoji: productForm.emoji,
        description: (productForm.description || '').trim(),
      };
      if (imageData) fields.imageData = imageData;
      const { data } = isCreating
        ? await createProduct(fields)
        : await updateProduct(selectedProduct._id, {
          name,
          category: resolvedCategory,
          price: priceValue,
          stock: stockValue,
          availability: productForm.availability,
          description: (productForm.description || '').trim(),
          ...(imageData ? { imageData } : {}),
        });

      if (isCreating) {
        setProducts(current => [data, ...current]);
        setSelectedId(data._id);
        setIsCreating(false);
      } else {
        setProducts(current => current.map(product => product._id === data._id ? data : product));
      }
      setFormValues({
        productId: data._id,
        name: data.name,
        category: data.category,
        customCategory: '',
        price: data.price,
        stock: data.stock,
        availability: data.availability,
        description: data.description || '',
      });
      setImageData('');
      setConfirmDelete(false);
      if (fileInput.current) fileInput.current.value = '';
      toast.success(isCreating ? `${data.name} added.` : `${data.name} updated.`);
    } catch (error) {
      toast.error(error.response?.data?.message || `Could not ${isCreating ? 'add' : 'update'} the product.`);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!selectedProduct) return;

    setDeleting(true);
    try {
      await deleteProduct(selectedProduct._id);
      const remaining = products.filter(product => product._id !== selectedProduct._id);
      setProducts(remaining);
      setSelectedId(remaining[0]?._id || '');
      setFormValues(null);
      setImageData('');
      setConfirmDelete(false);
      if (fileInput.current) fileInput.current.value = '';
      toast.success(`${selectedProduct.name} deleted.`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not delete the product.');
    } finally {
      setDeleting(false);
    }
  }

  function startNewProduct() {
    setSelectedId('');
    setIsCreating(true);
    setFormValues({ ...NEW_PRODUCT });
    setImageData('');
    setConfirmDelete(false);
    if (fileInput.current) fileInput.current.value = '';
  }

  return (
    <main className="admin-products-page">
      <header className="admin-products-header">
        <div>
          <p className="admin-eyebrow">FreshMart administration</p>
          <h1>Inventory</h1>
          <p className="admin-products-subtitle">Update stock and product photos.</p>
        </div>
        <div className="admin-header-actions">
          <span>Signed in as {user.name}</span>
          <button className="btn btn-outline btn-sm" onClick={() => navigate('/admin/orders')}>Customer orders</button>
          <button className="btn btn-outline btn-sm" onClick={handleLogout}>Log out</button>
        </div>
      </header>

      {loading ? (
        <div className="spinner-wrap"><div className="spinner" /><p>Loading inventory…</p></div>
      ) : (
        <div className="admin-inventory-layout">
          <section className="admin-product-list" aria-label="Products">
            <div className="admin-product-list-heading">
              <h2>Products <span>{products.length}</span></h2>
              <button className="btn btn-primary btn-sm" type="button" onClick={startNewProduct}>
                Add new product
              </button>
            </div>
            {products.length === 0 && <p className="admin-help-text">No products available yet.</p>}
            {products.map(product => (
              <button
                type="button"
                key={product._id}
                className={`admin-product-option ${selectedId === product._id ? 'selected' : ''}`}
                onClick={() => {
                  setSelectedId(product._id);
                  setIsCreating(false);
                  setFormValues(null);
                  setImageData('');
                  setConfirmDelete(false);
                  if (fileInput.current) fileInput.current.value = '';
                }}
              >
                <span className="admin-product-option-image">
                  {product.imageContentType
                    ? <img src={getProductImageUrl(product._id)} alt="" />
                    : <span>{product.emoji}</span>}
                </span>
                <span className="admin-product-option-copy">
                  <strong>{product.name}</strong>
                  <small>{product.stock} in stock</small>
                </span>
              </button>
            ))}
          </section>

          {(isCreating || selectedProduct) && (
            <form className="admin-product-editor" onSubmit={handleSubmit}>
              <div className="admin-editor-heading">
                <div>
                  <p className="admin-eyebrow">{isCreating ? 'New product' : formatCategoryLabel(selectedProduct.category)}</p>
                  <h2>{isCreating ? 'Add a product' : selectedProduct.name}</h2>
                </div>
                <span className={`badge badge-${productForm.availability}`}>
                  {productForm.availability === 'available' ? 'In Stock' : productForm.availability === 'limited' ? 'Limited' : 'Unavailable'}
                </span>
              </div>

              <label className="admin-image-preview" htmlFor="product-image">
                {imageData ? (
                  <img src={imageData} alt="Selected product preview" />
                ) : selectedProduct?.imageContentType ? (
                  <img src={getProductImageUrl(selectedProduct._id)} alt={`${selectedProduct.name}`} />
                ) : (
                  <span className="admin-image-placeholder">{isCreating ? productForm.emoji : selectedProduct.emoji}</span>
                )}
              </label>

              <div className="form-group">
                <label htmlFor="product-name">Product name</label>
                <input
                  id="product-name"
                  className="input-field"
                  type="text"
                  maxLength="120"
                  value={productForm.name}
                  onChange={event => setFormValues({ ...productForm, name: event.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="product-image">Product image</label>
                <input
                  ref={fileInput}
                  id="product-image"
                  className="input-field"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                />
                <small className="admin-help-text">JPEG, PNG, or WebP; maximum 5 MB. Stored in the product database.</small>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="product-price">Price (₹)</label>
                  <input
                    id="product-price"
                    className="input-field"
                    type="number"
                    min="0"
                    step="0.01"
                    value={productForm.price}
                    onChange={event => setFormValues({ ...productForm, price: event.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="product-category">Category</label>
                  <select
                    id="product-category"
                    className="input-field"
                    value={productForm.category}
                    onChange={event => setFormValues({
                      ...productForm,
                      category: event.target.value,
                      customCategory: event.target.value === CUSTOM_CATEGORY_OPTION ? productForm.customCategory || '' : '',
                    })}
                  >
                    {categoryOptions.map(category => (
                      <option key={category} value={category}>{formatCategoryLabel(category)}</option>
                    ))}
                    <option value={CUSTOM_CATEGORY_OPTION}>+ Custom category…</option>
                  </select>
                </div>
              </div>

              {productForm.category === CUSTOM_CATEGORY_OPTION && (
                <div className="form-group">
                  <label htmlFor="product-custom-category">Custom category name</label>
                  <input
                    id="product-custom-category"
                    className="input-field"
                    type="text"
                    maxLength="60"
                    placeholder="e.g. Snacks, Frozen Foods, Organic"
                    value={productForm.customCategory || ''}
                    onChange={event => setFormValues({ ...productForm, customCategory: event.target.value })}
                    required
                  />
                </div>
              )}

              {isCreating && (
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="product-unit">Unit</label>
                    <input
                      id="product-unit"
                      className="input-field"
                      type="text"
                      maxLength="40"
                      value={productForm.unit}
                      onChange={event => setFormValues({ ...productForm, unit: event.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="product-emoji">Emoji</label>
                    <input
                      id="product-emoji"
                      className="input-field"
                      type="text"
                      maxLength="12"
                      value={productForm.emoji}
                      onChange={event => setFormValues({ ...productForm, emoji: event.target.value })}
                    />
                  </div>
                </div>
              )}

              <div className="form-group">
                <label htmlFor="product-description">Description</label>
                <textarea
                  id="product-description"
                  className="input-field"
                  rows="3"
                  maxLength="300"
                  value={productForm.description || ''}
                  onChange={event => setFormValues({ ...productForm, description: event.target.value })}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="product-stock">Stock quantity</label>
                  <input
                    id="product-stock"
                    className="input-field"
                    type="number"
                    min="0"
                    step="1"
                    value={productForm.stock}
                    onChange={event => setFormValues({ ...productForm, stock: event.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="product-availability">Availability</label>
                  <select
                    id="product-availability"
                    className="input-field"
                    value={productForm.availability}
                    onChange={event => setFormValues({ ...productForm, availability: event.target.value })}
                  >
                    <option value="available">Available</option>
                    <option value="limited">Limited</option>
                    <option value="unavailable">Unavailable</option>
                  </select>
                </div>
              </div>

              <div className="admin-editor-actions">
                <button className="btn btn-primary" type="submit" disabled={saving || deleting}>
                  {saving ? 'Saving…' : isCreating ? 'Add product' : 'Save product'}
                </button>
                {!isCreating && selectedProduct && (
                  confirmDelete ? (
                    <div className="admin-delete-confirm">
                      <button className="btn btn-danger" type="button" disabled={saving || deleting} onClick={handleDelete}>
                        {deleting ? 'Deleting…' : 'Confirm delete'}
                      </button>
                      <button className="btn btn-outline" type="button" disabled={deleting} onClick={() => setConfirmDelete(false)}>
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button className="btn btn-danger" type="button" disabled={saving || deleting} onClick={() => setConfirmDelete(true)}>
                      Delete product
                    </button>
                  )
                )}
              </div>
            </form>
          )}
        </div>
      )}
    </main>
  );
}
