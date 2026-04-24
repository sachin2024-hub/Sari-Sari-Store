import { useState, useEffect } from 'react';
import { API_URL } from '../../utils/constants.js';
import '../../styles/admin/ManageProducts.css';
import { t } from '../../i18n/appStrings.js';

export default function InventoryMonitoring({ language = 'English' }) {
  const tr = (key) => t(key, language);
  const [products, setProducts] = useState([]);
  const [lowStockAlertEnabled, setLowStockAlertEnabled] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const pageSize = 15;
  const [page, setPage] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    barcode: '',
    category_id: '',
    description: '',
    price: '',
    cost: '',
    stock_quantity: '',
    reorder_point: '10',
    unit: 'piece'
  });

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/settings`);
        const data = await res.json();
        if (!cancelled && data.ok && data.settings) {
          setLowStockAlertEnabled(Boolean(data.settings.low_stock_alert));
        }
      } catch {
        /* keep default */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch(`${API_URL}/api/products`);
      const data = await res.json();

      if (data.ok) {
        setProducts(data.products || []);
        setPage(1);
      } else {
        setError(data.message || 'Failed to load products');
      }
    } catch (err) {
      console.error('Error fetching products:', err);
      setError('Cannot connect to server. Please check if backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const lowStock = products.filter((p) => (parseInt(p.stock_quantity) || 0) <= (parseInt(p.reorder_point) || 10));
  const outOfStock = products.filter((p) => (parseInt(p.stock_quantity) || 0) <= 0);

  const startEdit = (product) => {
    const confirmed = window.confirm(`Do you want to edit "${product.name}"?`);
    if (!confirmed) return;

    setEditingProduct(product);
    setFormData({
      name: product.name || '',
      barcode: product.barcode || '',
      category_id: product.category_id || '',
      description: product.description || '',
      price: product.price ?? '',
      cost: product.cost ?? '',
      stock_quantity: product.stock_quantity ?? '',
      reorder_point: product.reorder_point ?? '10',
      unit: product.unit || 'piece'
    });
    setShowForm(true);
  };

  const handleCancel = () => {
    setEditingProduct(null);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name || !formData.price || formData.stock_quantity === '') {
      setError('Name, price, and stock quantity are required');
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/products/${editingProduct.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      let data = {};
      try {
        data = await response.json();
      } catch (e) {
        // ignore
      }

      if (response.ok && data.ok !== false) {
        setError('');
        setShowForm(false);
        setEditingProduct(null);
        fetchProducts();
      } else {
        setError((data && data.message) || 'Failed to update product');
      }
    } catch (err) {
      console.error('Error updating product:', err);
      setError('Unable to update product. Please check if backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (product) => {
    const confirmed = window.confirm(`Are you sure you want to delete "${product.name}"?`);
    if (!confirmed) return;

    try {
      setLoading(true);
      setError('');
      const response = await fetch(`${API_URL}/api/products/${product.id}`, { method: 'DELETE' });

      let data = {};
      try {
        data = await response.json();
      } catch (e) {
        // ignore
      }

      if (response.ok && data.ok !== false) {
        fetchProducts();
      } else {
        setError((data && data.message) || 'Failed to delete product');
      }
    } catch (err) {
      console.error('Error deleting product:', err);
      setError('Unable to delete product. Please check if backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(products.length / pageSize));
  const paginatedProducts = products.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="manage-section">
      <div className="section-header">
        <h3>{tr('inventory_title')}</h3>
        <button type="button" className="btn-secondary" onClick={fetchProducts} disabled={loading}>
          {tr('refresh_stock')}
        </button>
      </div>

      <div className="info-card">
        <div className="info-icon">📊</div>
        <div className="info-content">
          <h4>Track Store Inventory</h4>
          <p>
            Monitor stock levels, set reorder points, and get alerts when products are running low in your Sari-Sari store.
          </p>
        </div>
      </div>

      <div className="inventory-summary" style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 140, padding: 16, borderRadius: 12, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
          <div style={{ fontSize: 14, color: '#166534', fontWeight: 600 }}>Total Products</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: '#166534' }}>{products.length}</div>
        </div>
        <div style={{ flex: 1, minWidth: 140, padding: 16, borderRadius: 12, background: '#fef3c7', border: '1px solid #fde68a' }}>
          <div style={{ fontSize: 14, color: '#92400e', fontWeight: 600 }}>Low Stock</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: '#92400e' }}>{lowStock.length}</div>
        </div>
        <div style={{ flex: 1, minWidth: 140, padding: 16, borderRadius: 12, background: '#fef2f2', border: '1px solid #fecaca' }}>
          <div style={{ fontSize: 14, color: '#991b1b', fontWeight: 600 }}>Out of Stock</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: '#991b1b' }}>{outOfStock.length}</div>
        </div>
      </div>

      {lowStock.length > 0 && lowStockAlertEnabled && (
        <div style={{ marginBottom: 24, padding: 16, background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 12 }}>
          <h4 style={{ margin: '0 0 8px 0', color: '#92400e' }}>Low Stock Alert</h4>
          <p style={{ margin: 0, fontSize: 14, color: '#92400e' }}>
            The following products are at or below reorder point and may need restocking.
          </p>
        </div>
      )}

      {showForm && editingProduct && (
        <form className="product-form" onSubmit={handleSubmit} style={{ marginBottom: 24 }}>
          <div className="section-header" style={{ marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: 18 }}>{tr('common_edit')}</h3>
            <button type="button" className="btn-secondary" onClick={handleCancel}>
              {`✕ ${tr('common_cancel')}`}
            </button>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Product Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Barcode (Optional)</label>
              <input
                type="text"
                value={formData.barcode}
                onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Price (₱) *</label>
              <input
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Cost (₱) (Optional)</label>
              <input
                type="number"
                step="0.01"
                value={formData.cost}
                onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Stock Quantity *</label>
              <input
                type="number"
                value={formData.stock_quantity}
                onChange={(e) => setFormData({ ...formData, stock_quantity: e.target.value })}
                required
              />
            </div>
            <div className="form-row-inline">
              <div className="form-group">
                <label>Reorder Point</label>
                <input
                  type="number"
                  value={formData.reorder_point}
                  onChange={(e) => setFormData({ ...formData, reorder_point: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Unit</label>
                <select value={formData.unit} onChange={(e) => setFormData({ ...formData, unit: e.target.value })}>
                  <option value="piece">Piece</option>
                  <option value="pack">Pack</option>
                  <option value="bottle">Bottle</option>
                  <option value="box">Box</option>
                  <option value="kg">Kilogram</option>
                </select>
              </div>
            </div>
          </div>

          <div className="form-group">
            <label>Description (Optional)</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows="3"
            />
          </div>

          {error && (
            <div className={`form-message ${'error'}`} style={{ marginTop: 8 }}>
              {error}
            </div>
          )}

          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Saving...' : tr('common_save_changes')}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="loading-state">Loading inventory...</div>
      ) : error ? (
        <div className="error-state">{error}</div>
      ) : products.length === 0 ? (
        <div className="empty-state">No products found. Add products in Manage Products.</div>
      ) : (
        <div className="products-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Reorder Point</th>
                <th>Unit</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedProducts.map((p) => {
                const stock = parseInt(p.stock_quantity) || 0;
                const reorder = parseInt(p.reorder_point) || 10;
                const isLow = stock <= reorder;
                const isOut = stock <= 0;
                let status = 'OK';
                let statusStyle = { padding: '4px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600 };
                if (isOut) {
                  status = 'Out of Stock';
                  statusStyle = { ...statusStyle, background: '#fecaca', color: '#991b1b' };
                } else if (isLow) {
                  status = 'Low Stock';
                  statusStyle = { ...statusStyle, background: '#fef3c7', color: '#92400e' };
                } else {
                  status = 'In Stock';
                  statusStyle = { ...statusStyle, background: '#dcfce7', color: '#166534' };
                }
                const rowStyle = isOut ? { background: '#fef2f2' } : isLow ? { background: '#fffbeb' } : {};
                return (
                  <tr key={p.id} style={rowStyle}>
                    <td>{p.name}</td>
                    <td>₱{Number(p.price).toFixed(2)}</td>
                    <td>{stock}</td>
                    <td>{reorder}</td>
                    <td>{p.unit || 'piece'}</td>
                    <td><span style={statusStyle}>{status}</span></td>
                    <td>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ marginRight: 8 }}
                        onClick={() => startEdit(p)}
                      >
                        {tr('common_edit')}
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}
                        onClick={() => handleDelete(p)}
                      >
                        {tr('common_delete')}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {products.length > pageSize && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, padding: '14px 0 18px', alignItems: 'center' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                {tr('common_prev')}
              </button>
              <span style={{ fontWeight: 800, color: '#374151' }}>
                Page {page} / {totalPages}
              </span>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                {tr('common_next')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
