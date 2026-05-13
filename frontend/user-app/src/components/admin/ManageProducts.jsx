import { useState, useEffect } from 'react'
import '../../styles/admin/ManageProducts.css'
import { t } from '../../i18n/appStrings.js'
import { addArchiveEntry } from '../../utils/archiveService.js'
import ConfirmDialog from './ConfirmDialog.jsx'

const API_URL = 'http://localhost:5000';

export default function ManageProducts({ language = 'English', currentUser }) {
  const tr = (key) => t(key, language);
  const normalizeNonNegativeInt = (value) => {
    if (value === '') return '';
    const parsed = Number(value);
    if (Number.isNaN(parsed)) return '';
    return String(Math.max(0, Math.floor(parsed)));
  };
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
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
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [confirmState, setConfirmState] = useState({ open: false, mode: '', item: null });
  const pageSize = 5;
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/products`);
      const data = await response.json();
      
      if (data.ok) {
        setProducts(data.products || []);
        setPage(1);
      }
    } catch (err) {
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setMessageType('');

    if (!formData.name || !formData.price || !formData.stock_quantity) {
      setMessage('Name, price, and stock quantity are required');
      setMessageType('error');
      return;
    }

    const payload = {
      ...formData,
      stock_quantity: Math.max(0, parseInt(formData.stock_quantity, 10) || 0),
    };

    try {
      setLoading(true);
      const isEditing = !!editingProduct;
      const url = isEditing
        ? `${API_URL}/api/products/${editingProduct.id}`
        : `${API_URL}/api/products`;
      const method = isEditing ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        let errorMessage = 'Failed to create product';
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch {
          errorMessage = response.statusText || errorMessage;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();

      if (data.ok) {
        setMessage(isEditing ? 'Product updated successfully!' : 'Product created successfully!');
        setMessageType('success');
        setFormData({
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
        setEditingProduct(null);
        setShowForm(false);
        fetchProducts();
      } else {
        setMessage(data.message || (isEditing ? 'Failed to update product' : 'Failed to create product'));
        setMessageType('error');
      }
    } catch (error) {
      console.error('Error creating product:', error);
      if (error.name === 'TypeError' || error.message.includes('fetch')) {
        setMessage('Cannot connect to server. Please make sure the backend server is running on port 5000.');
      } else {
        setMessage(error.message || 'Unable to connect to server. Please check if backend is running.');
      }
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const startCreate = () => {
    setEditingProduct(null);
    setFormData({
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
    setShowForm(true);
  };

  const openEditForm = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name || '',
      barcode: product.barcode || '',
      category_id: product.category_id || '',
      description: product.description || '',
      price: product.price ?? '',
      cost: product.cost ?? '',
      stock_quantity: normalizeNonNegativeInt(product.stock_quantity ?? ''),
      reorder_point: product.reorder_point ?? '10',
      unit: product.unit || 'piece'
    });
    setShowForm(true);
  };

  const deleteProduct = async (product) => {
    try {
      setLoading(true);
      setMessage('');
      setMessageType('');

      const response = await fetch(`${API_URL}/api/products/${product.id}`, {
        method: 'DELETE'
      });

      let data = {};
      try {
        data = await response.json();
      } catch {
        // Non-JSON response (e.g. 404 HTML) – ignore parse error, handle by status below
      }

      if (response.ok && data.ok !== false) {
        addArchiveEntry({
          type: 'product',
          name: product.name || 'Unknown Product',
          deletedBy: {
            id: currentUser?.id || null,
            name: currentUser?.name || null,
            email: currentUser?.email || null,
          },
          details: {
            price: product.price ?? null,
            stock_quantity: product.stock_quantity ?? null,
            unit: product.unit || null,
          },
          originalData: {
            name: product.name || '',
            barcode: product.barcode || '',
            category_id: product.category_id || '',
            description: product.description || '',
            price: product.price ?? '',
            cost: product.cost ?? '',
            stock_quantity: product.stock_quantity ?? '',
            reorder_point: product.reorder_point ?? '10',
            unit: product.unit || 'piece',
          },
        });
        setProducts((prev) => prev.filter((p) => p.id === undefined ? p !== product : p.id !== product.id));
        setMessage((data && data.message) || 'Product deleted successfully.');
        setMessageType('success');
      } else {
        setMessage((data && data.message) || 'Failed to delete product');
        setMessageType('error');
      }
    } catch (error) {
      console.error('Error deleting product:', error);
      setMessage('Unable to delete product. Please check if backend is running.');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const openConfirm = (mode, item) => setConfirmState({ open: true, mode, item });
  const closeConfirm = () => setConfirmState({ open: false, mode: '', item: null });
  const handleConfirm = () => {
    if (!confirmState.item) return closeConfirm();
    if (confirmState.mode === 'edit') {
      openEditForm(confirmState.item);
      closeConfirm();
      return;
    }
    if (confirmState.mode === 'delete') {
      deleteProduct(confirmState.item);
      closeConfirm();
    }
  };

  return (
    <div className="manage-section">
      <div className="section-header">
        <h3>{tr('product_mgmt_title')}</h3>
        <button 
          className="btn-primary" 
          onClick={() => {
            if (showForm && editingProduct) {
              // If closing while editing, reset editing state
              setEditingProduct(null);
            }
            if (showForm) {
              setShowForm(false);
            } else {
              startCreate();
            }
          }}
        >
          {showForm ? `✕ ${tr('common_cancel')}` : editingProduct ? tr('common_edit') : tr('add_new_product')}
        </button>
      </div>

      {showForm && (
        <form className="product-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Product Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Coca-Cola 500ml"
                required
              />
            </div>
            <div className="form-group">
              <label>Barcode (Optional)</label>
              <input
                type="text"
                value={formData.barcode}
                onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                placeholder="Enter barcode"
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
                placeholder="25.00"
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
                placeholder="20.00"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Stock Quantity *</label>
              <input
                type="number"
                min="0"
                value={formData.stock_quantity}
                onChange={(e) => setFormData({ ...formData, stock_quantity: normalizeNonNegativeInt(e.target.value) })}
                placeholder="100"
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
                  placeholder="10"
                />
              </div>
              <div className="form-group">
                <label>Unit</label>
                <select
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                >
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
              placeholder="Product description..."
              rows="3"
            />
          </div>

          {message && (
            <div className={`form-message ${messageType}`}>
              {messageType === 'success' ? '✓' : '✕'} {message}
            </div>
          )}

          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? (editingProduct ? 'Saving...' : 'Creating...') : (editingProduct ? 'Save Changes' : 'Create Product')}
            </button>
          </div>
        </form>
      )}

      <div className="info-card">
        <div className="info-icon">📦</div>
        <div className="info-content">
          <h4>Manage Store Products</h4>
          <p>Add, edit, and manage all products in your Sari-Sari store. Track items like Coca-Cola, Chippy, Cloud 9, and other store items.</p>
        </div>
      </div>

      <div className="products-table-container">
        {loading && products.length === 0 ? (
          <div className="loading-state">Loading products...</div>
        ) : products.length === 0 ? (
          <div className="empty-state">No products found. Add your first product above!</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Product Name</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Unit</th>
                <th>Status</th>
                <th>{tr('common_actions')}</th>
              </tr>
            </thead>
            <tbody>
              {products.slice((page - 1) * pageSize, page * pageSize).map((product) => (
                <tr key={product.id}>
                  <td className="product-name">{product.name}</td>
                  <td>₱{parseFloat(product.price).toFixed(2)}</td>
                  <td>{product.stock_quantity}</td>
                  <td>{product.unit}</td>
                  <td>
                    {product.stock_quantity <= (product.reorder_point || 10) ? (
                      <span className="status-badge low-stock">Low Stock</span>
                    ) : (
                      <span className="status-badge in-stock">In Stock</span>
                    )}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => openConfirm('edit', product)}
                      style={{ marginRight: 8 }}
                    >
                      {tr('common_edit')}
                    </button>
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => openConfirm('delete', product)}
                    >
                      {tr('common_delete')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {products.length > pageSize && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 16, alignItems: 'center' }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            {tr('common_prev')}
          </button>
          <span style={{ fontWeight: 800, color: '#374151' }}>
            Page {page} / {Math.max(1, Math.ceil(products.length / pageSize))}
          </span>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setPage((p) => Math.min(Math.max(1, Math.ceil(products.length / pageSize)), p + 1))}
            disabled={page === Math.max(1, Math.ceil(products.length / pageSize))}
          >
            {tr('common_next')}
          </button>
        </div>
      )}
      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.mode === 'delete' ? 'Delete Item' : 'Edit Item'}
        message={
          confirmState.mode === 'delete'
            ? `Are you sure you want to delete this?\n${confirmState.item?.name || ''}`
            : `Are you sure you want to edit this?\n${confirmState.item?.name || ''}`
        }
        confirmLabel={confirmState.mode === 'delete' ? 'Delete' : 'Edit'}
        tone={confirmState.mode === 'delete' ? 'danger' : 'default'}
        onConfirm={handleConfirm}
        onCancel={closeConfirm}
      />
    </div>
  );
}
