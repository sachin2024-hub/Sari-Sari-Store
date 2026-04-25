import { useState, useEffect } from 'react'
import '../../styles/admin/ManageCustomers.css'
import { t } from '../../i18n/appStrings.js'
import { addArchiveEntry } from '../../utils/archiveService.js'
import ConfirmDialog from './ConfirmDialog.jsx'

const API_URL = 'http://localhost:5000';

export default function ManageCustomers({ language = 'English', currentUser }) {
  const tr = (key) => t(key, language);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const pageSize = 15;
  const [page, setPage] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    phone_number: '',
    address: '',
    email: ''
  });
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [confirmState, setConfirmState] = useState({ open: false, mode: '', item: null });

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/customers`);
      const data = await response.json();
      
      if (data.ok) {
        setCustomers(data.customers || []);
        setPage(1);
      }
    } catch (err) {
      console.error('Error fetching customers:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setMessageType('');

    if (!formData.name) {
      setMessage('Name is required');
      setMessageType('error');
      return;
    }

    try {
      setLoading(true);
      const isEditing = !!editingCustomer;
      const url = isEditing
        ? `${API_URL}/api/customers/${editingCustomer.id}`
        : `${API_URL}/api/customers`;
      const method = isEditing ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        let errorMessage = 'Failed to create customer';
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
        setMessage(isEditing ? 'Customer updated successfully!' : 'Customer created successfully!');
        setMessageType('success');
        setFormData({
          name: '',
          phone_number: '',
          address: '',
          email: ''
        });
        setEditingCustomer(null);
        setShowForm(false);
        fetchCustomers();
      } else {
        setMessage(data.message || (isEditing ? 'Failed to update customer' : 'Failed to create customer'));
        setMessageType('error');
      }
    } catch (error) {
      console.error('Error creating customer:', error);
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
    setMessage('');
    setMessageType('');
    setEditingCustomer(null);
    setFormData({
      name: '',
      phone_number: '',
      address: '',
      email: ''
    });
    setShowForm(true);
  };

  const openEditForm = (customer) => {
    setMessage('');
    setMessageType('');
    setEditingCustomer(customer);
    setFormData({
      name: customer.name || '',
      phone_number: customer.phone_number || '',
      address: customer.address || '',
      email: customer.email || ''
    });
    setShowForm(true);
  };

  const handleCancel = () => {
    setEditingCustomer(null);
    setShowForm(false);
  };

  const deleteCustomer = async (customer) => {
    try {
      setLoading(true);
      setMessage('');
      setMessageType('');

      const response = await fetch(`${API_URL}/api/customers/${customer.id}`, {
        method: 'DELETE'
      });

      let data = {};
      try {
        data = await response.json();
      } catch {
        // ignore non-json
      }

      if (response.ok && data.ok !== false) {
        addArchiveEntry({
          type: 'customer',
          name: customer.name || 'Unknown Customer',
          deletedBy: {
            id: currentUser?.id || null,
            name: currentUser?.name || null,
            email: currentUser?.email || null,
          },
          details: {
            email: customer.email || null,
            phone_number: customer.phone_number || null,
            address: customer.address || null,
          },
          originalData: {
            name: customer.name || '',
            email: customer.email || '',
            phone_number: customer.phone_number || '',
            address: customer.address || '',
          },
        });
        setMessage(data.message || 'Customer deleted successfully.');
        setMessageType('success');
        fetchCustomers();
      } else {
        setMessage((data && data.message) || 'Failed to delete customer');
        setMessageType('error');
      }
    } catch (error) {
      console.error('Error deleting customer:', error);
      setMessage('Unable to delete customer. Please check if backend is running.');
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
      deleteCustomer(confirmState.item);
      closeConfirm();
    }
  };

  const totalPages = Math.max(1, Math.ceil(customers.length / pageSize));
  const paginatedCustomers = customers.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="manage-section">
      <div className="section-header">
        <h3>{tr('customer_mgmt_title')}</h3>
        <button className="btn-primary" onClick={showForm ? handleCancel : startCreate}>
          {showForm ? `✕ ${tr('common_cancel')}` : tr('add_new_customer')}
        </button>
      </div>

      {message && !showForm && (
        <div className={`form-message ${messageType}`} style={{ marginBottom: 16 }}>
          {messageType === 'success' ? '✓' : '✕'} {message}
        </div>
      )}

      {showForm && (
        <form className="customer-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Full Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter customer name"
                required
              />
            </div>
            <div className="form-group">
              <label>Phone Number</label>
              <input
                type="text"
                value={formData.phone_number}
                onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                placeholder="09XX XXX XXXX"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Email (Optional)</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="customer@email.com"
              />
            </div>
            <div className="form-group">
              <label>Address (Optional)</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Enter address"
              />
            </div>
          </div>

          {message && (
            <div className={`form-message ${messageType}`}>
              {messageType === 'success' ? '✓' : '✕'} {message}
            </div>
          )}

          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? (editingCustomer ? 'Saving...' : 'Creating...') : (editingCustomer ? 'Save Changes' : 'Create Customer')}
            </button>
          </div>
        </form>
      )}

      <div className="info-card">
        <div className="info-icon">👥</div>
        <div className="info-content">
          <h4>Manage Store Customers</h4>
          <p>Keep track of your regular customers, their purchase history, and contact information for your Sari-Sari store.</p>
        </div>
      </div>

      <div className="customers-table-container">
        {loading && customers.length === 0 ? (
          <div className="loading-state">Loading customers...</div>
        ) : customers.length === 0 ? (
          <div className="empty-state">No customers found. Add your first customer above!</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone Number</th>
                <th>Email</th>
                <th>Address</th>
                <th>Date Added</th>
                <th>{tr('common_actions')}</th>
              </tr>
            </thead>
            <tbody>
              {paginatedCustomers.map((customer) => (
                <tr key={customer.id}>
                  <td className="customer-name">{customer.name}</td>
                  <td>{customer.phone_number || 'N/A'}</td>
                  <td>{customer.email || 'N/A'}</td>
                  <td>{customer.address || 'N/A'}</td>
                  <td>{customer.created_at ? new Date(customer.created_at).toLocaleDateString() : 'N/A'}</td>
                  <td>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ marginRight: 8 }}
                      onClick={() => openConfirm('edit', customer)}
                    >
                      {tr('common_edit')}
                    </button>
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => openConfirm('delete', customer)}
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

      {customers.length > pageSize && (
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
