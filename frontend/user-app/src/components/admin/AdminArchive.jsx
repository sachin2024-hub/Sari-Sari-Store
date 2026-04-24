import { useMemo, useState } from 'react';
import { API_URL } from '../../utils/constants.js';
import {
  getArchiveEntries,
  clearArchiveEntries,
  removeArchiveEntry,
  removeArchiveEntries,
} from '../../utils/archiveService.js';

export default function AdminArchive() {
  const [entries, setEntries] = useState(() => getArchiveEntries());
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [restoringId, setRestoringId] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);

  const sortedEntries = useMemo(
    () =>
      [...entries].sort(
        (a, b) =>
          new Date(b.archivedAt || 0).getTime() - new Date(a.archivedAt || 0).getTime()
      ),
    [entries]
  );

  const categoryCounts = useMemo(() => {
    return {
      all: sortedEntries.length,
      product: sortedEntries.filter((e) => e.type === 'product').length,
      customer: sortedEntries.filter((e) => e.type === 'customer').length,
      user: sortedEntries.filter((e) => e.type === 'user').length,
    };
  }, [sortedEntries]);

  const visibleEntries = useMemo(() => {
    if (activeCategory === 'all') return sortedEntries;
    return sortedEntries.filter((entry) => entry.type === activeCategory);
  }, [activeCategory, sortedEntries]);

  const buildRestorePayload = (entry) => {
    if (!entry) return null;
    if (entry.originalData && typeof entry.originalData === 'object') {
      return { ...entry.originalData };
    }

    const details = entry.details || {};

    if (entry.type === 'product') {
      return {
        name: entry.name || 'Restored Product',
        barcode: details.barcode || '',
        category_id: details.category_id || '',
        description: details.description || '',
        price: details.price ?? 1,
        cost: details.cost ?? '',
        stock_quantity: details.stock_quantity ?? 0,
        reorder_point: details.reorder_point ?? 10,
        unit: details.unit || 'piece',
      };
    }

    if (entry.type === 'customer') {
      return {
        name: entry.name || 'Restored Customer',
        email: details.email || '',
        phone_number: details.phone_number || '',
        address: details.address || '',
      };
    }

    if (entry.type === 'user') {
      return {
        name: entry.name || 'Restored User',
        email: details.email || '',
        role: details.role || 'cashier',
        phone_number: details.phone_number || '',
      };
    }

    return null;
  };

  const allVisibleSelected =
    visibleEntries.length > 0 && visibleEntries.every((entry) => selectedIds.includes(entry.id));

  const toggleSelectRow = (entryId) => {
    setSelectedIds((prev) =>
      prev.includes(entryId) ? prev.filter((id) => id !== entryId) : [...prev, entryId]
    );
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(visibleEntries.map((entry) => entry.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
      return;
    }

    const next = new Set(selectedIds);
    visibleEntries.forEach((entry) => next.add(entry.id));
    setSelectedIds([...next]);
  };

  const restoreEntry = async (entry) => {
    setMessage('');
    setMessageType('');

    if (!entry?.type) {
      setMessage('This archive record cannot be restored.');
      setMessageType('error');
      return;
    }

    const endpointMap = {
      customer: '/api/customers',
      product: '/api/products',
      user: '/api/users',
    };

    const endpoint = endpointMap[entry.type];
    if (!endpoint) {
      setMessage(`No restore endpoint available for ${entry.type}.`);
      setMessageType('error');
      return;
    }

    const confirmed = window.confirm(
      `Restore "${entry.name || 'this item'}" back to active records?`
    );
    if (!confirmed) return;

    try {
      setRestoringId(entry.id);
      const payload = buildRestorePayload(entry);
      if (!payload) {
        setMessage('This archive record cannot be restored.');
        setMessageType('error');
        setRestoringId('');
        return;
      }

      if (entry.type === 'user') {
        if (!payload.email) {
          const tempEmail = window.prompt(
            `Enter email for "${entry.name || 'this user'}" to restore:`,
            ''
          );
          if (!tempEmail) {
            setRestoringId('');
            return;
          }
          payload.email = tempEmail.trim();
        }

        const tempPassword = window.prompt(
          `Set a temporary password for "${entry.name || 'this user'}" (min 4 chars):`,
          '1234'
        );
        if (!tempPassword) {
          setRestoringId('');
          return;
        }
        if (tempPassword.trim().length < 4) {
          setMessage('Temporary password must be at least 4 characters.');
          setMessageType('error');
          setRestoringId('');
          return;
        }
        payload.password = tempPassword.trim();
      }

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.ok === false) {
        setMessage(data.message || 'Restore failed.');
        setMessageType('error');
        return;
      }

      const nextEntries = removeArchiveEntry(entry.id);
      setEntries(nextEntries);
      setSelectedIds((prev) => prev.filter((id) => id !== entry.id));
      setMessage(`${entry.name || 'Item'} restored successfully.`);
      setMessageType('success');
    } catch (error) {
      console.error('Restore failed:', error);
      setMessage('Unable to restore right now. Please check backend connection.');
      setMessageType('error');
    } finally {
      setRestoringId('');
    }
  };

  const handleClearAll = () => {
    const confirmed = window.confirm('Are you sure you want to clear all archived items?');
    if (!confirmed) return;
    clearArchiveEntries();
    setEntries([]);
    setSelectedIds([]);
    setMessage('Archive cleared.');
    setMessageType('success');
  };

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    const confirmed = window.confirm(
      `Delete ${selectedIds.length} selected archived item(s)? This cannot be undone.`
    );
    if (!confirmed) return;

    const nextEntries = removeArchiveEntries(selectedIds);
    setEntries(nextEntries);
    setSelectedIds([]);
    setMessage('Selected archived items were deleted.');
    setMessageType('success');
  };

  return (
    <div className="manage-section">
      <div className="section-header">
        <h3>Archive</h3>
        <div className="header-buttons">
          <button
            type="button"
            className="btn-secondary"
            onClick={toggleSelectAllVisible}
            disabled={visibleEntries.length === 0}
          >
            {allVisibleSelected ? 'Unselect All' : 'Select All'}
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={handleDeleteSelected}
            disabled={selectedIds.length === 0}
          >
            Delete Selected
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={handleClearAll}
            disabled={entries.length === 0}
          >
            Clear Archive
          </button>
        </div>
      </div>

      {message && (
        <div className={`form-message ${messageType}`} style={{ marginBottom: 16 }}>
          {messageType === 'success' ? '✓' : '✕'} {message}
        </div>
      )}

      <div className="header-buttons" style={{ marginBottom: 14 }}>
        <button
          type="button"
          className={activeCategory === 'all' ? 'btn-primary' : 'btn-secondary'}
          onClick={() => setActiveCategory('all')}
        >
          All ({categoryCounts.all})
        </button>
        <button
          type="button"
          className={activeCategory === 'product' ? 'btn-primary' : 'btn-secondary'}
          onClick={() => setActiveCategory('product')}
        >
          Products ({categoryCounts.product})
        </button>
        <button
          type="button"
          className={activeCategory === 'customer' ? 'btn-primary' : 'btn-secondary'}
          onClick={() => setActiveCategory('customer')}
        >
          Customers ({categoryCounts.customer})
        </button>
        <button
          type="button"
          className={activeCategory === 'user' ? 'btn-primary' : 'btn-secondary'}
          onClick={() => setActiveCategory('user')}
        >
          Users ({categoryCounts.user})
        </button>
      </div>

      {visibleEntries.length === 0 ? (
        <div className="settings-note">No archived records yet.</div>
      ) : (
        <div className="customers-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 52 }}>Select</th>
                <th>Type</th>
                <th>Name</th>
                <th>Deleted At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleEntries.map((entry) => (
                <tr key={entry.id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(entry.id)}
                      onChange={() => toggleSelectRow(entry.id)}
                    />
                  </td>
                  <td style={{ textTransform: 'capitalize' }}>{entry.type || 'item'}</td>
                  <td>{entry.name || 'Unnamed'}</td>
                  <td>
                    {entry.archivedAt
                      ? new Date(entry.archivedAt).toLocaleString()
                      : 'Unknown date'}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => restoreEntry(entry)}
                      disabled={restoringId === entry.id}
                    >
                      {restoringId === entry.id ? 'Restoring...' : 'Restore'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
