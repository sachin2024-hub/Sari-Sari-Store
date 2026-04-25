import { useState, useEffect } from 'react'
import '../../styles/admin/ManageUsers.css'
import { t } from '../../i18n/appStrings.js'
import { addArchiveEntry } from '../../utils/archiveService.js'
import ConfirmDialog from './ConfirmDialog.jsx'

const API_URL = 'http://localhost:5000';

export default function ManageUsers({ currentUser, language = 'English' }) {
  const tr = (key) => t(key, language);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const pageSize = 15;
  const [page, setPage] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'cashier',
    phone_number: ''
  });
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [confirmState, setConfirmState] = useState({ open: false, mode: '', item: null });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/users`);
      const data = await response.json();
      
      if (data.ok) {
        setUsers(data.users || []);
        setPage(1);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setMessageType('');

    const isEditing = !!editingUser;
    if (!isEditing) {
      if (formData.password !== formData.confirmPassword) {
        setMessage('Passwords do not match');
        setMessageType('error');
        return;
      }

      if (formData.password.length < 4) {
        setMessage('Password must be at least 4 characters');
        setMessageType('error');
        return;
      }
    } else {
      // Editing: password is optional
      const hasPassword = (formData.password || '').trim().length > 0;
      if (hasPassword) {
        if (formData.password !== formData.confirmPassword) {
          setMessage('Passwords do not match');
          setMessageType('error');
          return;
        }
        if (formData.password.length < 4) {
          setMessage('Password must be at least 4 characters');
          setMessageType('error');
          return;
        }
      }
    }

    try {
      setLoading(true);
      const payload = {
        name: formData.name,
        email: formData.email,
        role: formData.role,
        phone_number: formData.phone_number || null
      };
      if (!isEditing || (formData.password || '').trim().length > 0) {
        payload.password = formData.password;
      }

      const url = isEditing
        ? `${API_URL}/api/users/${editingUser.id}`
        : `${API_URL}/api/users`;
      const method = isEditing ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (data.ok) {
        setMessage(isEditing ? 'User updated successfully!' : 'User created successfully!');
        setMessageType('success');
        setFormData({
          name: '',
          email: '',
          password: '',
          confirmPassword: '',
          role: 'cashier',
          phone_number: ''
        });
        setEditingUser(null);
        setShowForm(false);
        fetchUsers();
      } else {
        setMessage(data.message || (isEditing ? 'Failed to update user' : 'Failed to create user'));
        setMessageType('error');
      }
    } catch (error) {
      console.error('Error creating user:', error);
      setMessage('Unable to connect to server');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const startCreate = () => {
    setEditingUser(null);
    setFormData({
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      role: 'cashier',
      phone_number: ''
    });
    setShowForm(true);
  };

  const openEditForm = (user) => {
    setEditingUser(user);
    setFormData({
      name: user.name || '',
      email: user.email || '',
      password: '',
      confirmPassword: '',
      role: user.role || 'cashier',
      phone_number: user.phone_number || ''
    });
    setShowForm(true);
  };

  const handleCancel = () => {
    setEditingUser(null);
    setShowForm(false);
  };

  const deleteUser = async (user) => {
    try {
      setLoading(true);
      setMessage('');
      setMessageType('');

      const response = await fetch(`${API_URL}/api/users/${user.id}`, {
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
          type: 'user',
          name: user.name || 'Unknown User',
          deletedBy: {
            id: currentUser?.id || null,
            name: currentUser?.name || null,
            email: currentUser?.email || null,
          },
          details: {
            email: user.email || null,
            role: user.role || null,
            phone_number: user.phone_number || null,
          },
          originalData: {
            name: user.name || '',
            email: user.email || '',
            role: user.role || 'cashier',
            phone_number: user.phone_number || '',
          },
        });
        setMessage(data.message || 'User deleted successfully.');
        setMessageType('success');
        fetchUsers();
      } else {
        setMessage((data && data.message) || 'Failed to delete user');
        setMessageType('error');
      }
    } catch (error) {
      console.error('Error deleting user:', error);
      setMessage('Unable to delete user. Please check if backend is running.');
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
      deleteUser(confirmState.item);
      closeConfirm();
    }
  };

  const otherUsersAll = users.filter((u) => !currentUser?.id || u.id !== currentUser.id);
  const totalPages = Math.max(1, Math.ceil(otherUsersAll.length / pageSize));
  const paginatedOtherUsers = otherUsersAll.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="manage-section">
      <div className="section-header">
        <h3>{tr('user_mgmt_title')}</h3>
        <button className="btn-primary" onClick={showForm ? handleCancel : startCreate}>
          {showForm ? `✕ ${tr('common_cancel')}` : tr('add_new_user')}
        </button>
      </div>

      {showForm && (
        <form className="user-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter full name"
                required
              />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="Enter email"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Enter password"
                required={!editingUser}
              />
            </div>
            <div className="form-group">
              <label>Confirm Password</label>
              <input
                type="password"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                placeholder="Confirm password"
                required={!editingUser}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Role</label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                required
              >
                <option value="cashier">Cashier</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="form-group">
              <label>Phone Number (Optional)</label>
              <input
                type="text"
                value={formData.phone_number}
                onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                placeholder="Enter phone number"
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
              {loading ? (editingUser ? 'Saving...' : 'Creating...') : (editingUser ? 'Save Changes' : 'Create User')}
            </button>
          </div>
        </form>
      )}

      <div className="users-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Phone</th>
              <th>Status</th>
              <th>{tr('common_actions')}</th>
            </tr>
          </thead>
          <tbody>
            {loading && users.length === 0 ? (
              <tr>
                <td colSpan="6" className="loading-cell">Loading users...</td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan="6" className="empty-cell">No users found</td>
              </tr>
            ) : paginatedOtherUsers.length === 0 ? (
              <tr>
                <td colSpan="6" className="empty-cell">No other users. Add new users above.</td>
              </tr>
            ) : (
              paginatedOtherUsers.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`role-badge ${u.role}`}>
                      {u.role === 'admin' ? '👑 Admin' : '💼 Cashier'}
                    </span>
                  </td>
                  <td>{u.phone_number || 'N/A'}</td>
                  <td>
                    <span className="status-badge active">Active</span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ marginRight: 8 }}
                      onClick={() => openConfirm('edit', u)}
                    >
                      {tr('common_edit')}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}
                      onClick={() => openConfirm('delete', u)}
                    >
                      {tr('common_delete')}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {otherUsersAll.length > pageSize && (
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
