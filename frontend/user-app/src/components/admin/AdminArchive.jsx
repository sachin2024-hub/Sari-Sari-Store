import { useMemo, useRef, useState } from 'react';
import { API_URL } from '../../utils/constants.js';
import {
  getArchiveEntries,
  clearArchiveEntries,
  removeArchiveEntry,
  removeArchiveEntries,
} from '../../utils/archiveService.js';
import ConfirmDialog from './ConfirmDialog.jsx';

/* ─── tiny inline InputDialog (styled modal for prompt replacement) ─────── */
function InputDialog({ open, title, label, placeholder, defaultValue, onConfirm, onCancel }) {
  const [value, setValue] = useState(defaultValue ?? '');
  const inputRef = useRef(null);

  // reset value whenever dialog opens
  const prevOpen = useRef(false);
  if (open && !prevOpen.current) setValue(defaultValue ?? '');
  prevOpen.current = open;

  if (!open) return null;

  const handleConfirm = () => {
    onConfirm(value);
    setValue(defaultValue ?? '');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleConfirm();
    if (e.key === 'Escape') onCancel();
  };

  return (
    <div
      className="confirm-overlay"
      role="presentation"
      onClick={onCancel}
    >
      <div
        className="confirm-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        style={{ display: 'flex', flexDirection: 'column', gap: 0 }}
      >
        <h4 className="confirm-title">{title}</h4>
        {label && <p className="confirm-message" style={{ marginBottom: 10 }}>{label}</p>}
        <input
          ref={inputRef}
          autoFocus
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder ?? ''}
          style={{
            width: '100%',
            padding: '10px 12px',
            borderRadius: 8,
            border: '1.5px solid #d1d5db',
            fontSize: 14,
            outline: 'none',
            marginBottom: 18,
            boxSizing: 'border-box',
            transition: 'border-color 0.2s',
          }}
          onFocus={(e) => (e.target.style.borderColor = '#667eea')}
          onBlur={(e) => (e.target.style.borderColor = '#d1d5db')}
        />
        <div className="confirm-actions">
          <button type="button" className="confirm-btn confirm-btn-cancel" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="confirm-btn confirm-btn-primary" onClick={handleConfirm}>
            OK
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── helpers ────────────────────────────────────────────────────────────── */
const EMPTY_DIALOG = { open: false, title: '', message: '', tone: 'default', onConfirm: null };
const EMPTY_INPUT  = { open: false, title: '', label: '', placeholder: '', defaultValue: '', onConfirm: null };

function useConfirmDialog() {
  const [dialog, setDialog] = useState(EMPTY_DIALOG);

  const askConfirm = (message, { title = 'Please Confirm', tone = 'default' } = {}) =>
    new Promise((resolve) => {
      setDialog({
        open: true,
        title,
        message,
        tone,
        onConfirm: () => { setDialog(EMPTY_DIALOG); resolve(true); },
      });
    });

  const handleCancel = () => { setDialog(EMPTY_DIALOG); };

  return { dialog, askConfirm, handleCancel };
}

function useInputDialog() {
  const [inputDlg, setInputDlg] = useState(EMPTY_INPUT);

  const askInput = (title, { label = '', placeholder = '', defaultValue = '' } = {}) =>
    new Promise((resolve) => {
      setInputDlg({
        open: true,
        title,
        label,
        placeholder,
        defaultValue,
        onConfirm: (val) => { setInputDlg(EMPTY_INPUT); resolve(val); },
      });
    });

  const handleInputCancel = () => { setInputDlg(EMPTY_INPUT); };

  return { inputDlg, askInput, handleInputCancel };
}

/* ─── main component ─────────────────────────────────────────────────────── */
export default function AdminArchive() {
  const [entries, setEntries] = useState(() => getArchiveEntries());
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [restoringId, setRestoringId] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  const { dialog, askConfirm, handleCancel } = useConfirmDialog();
  const { inputDlg, askInput, handleInputCancel } = useInputDialog();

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

  const categoryEntries = useMemo(() => {
    if (activeCategory === 'all') return sortedEntries;
    return sortedEntries.filter((entry) => entry.type === activeCategory);
  }, [activeCategory, sortedEntries]);

  const visibleEntries = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    if (!term) return categoryEntries;
    return categoryEntries.filter((entry) => {
      const name = String(entry.name || '').toLowerCase();
      return name.includes(term);
    });
  }, [categoryEntries, searchQuery]);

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

  const restoreEntry = async (entry, { skipConfirm = false, defaultUserPassword = null } = {}) => {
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

    if (!skipConfirm) {
      const confirmed = await askConfirm(
        `Restore "${entry.name || 'this item'}" back to active records?`,
        { title: 'Restore Record' }
      );
      if (!confirmed) return;
    }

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
          if (skipConfirm) {
            setMessage(`Skipped restoring "${entry.name || 'user'}": missing email.`);
            setMessageType('error');
            setRestoringId('');
            return false;
          }
          const tempEmail = await askInput(
            `Enter Email`,
            {
              label: `Enter email for "${entry.name || 'this user'}" to restore:`,
              placeholder: 'user@example.com',
              defaultValue: '',
            }
          );
          if (!tempEmail) {
            setRestoringId('');
            return false;
          }
          payload.email = tempEmail.trim();
        }

        const tempPassword = skipConfirm
          ? defaultUserPassword || '1234'
          : await askInput(
            `Set Temporary Password`,
            {
              label: `Set a temporary password for "${entry.name || 'this user'}" (min 4 chars):`,
              placeholder: '••••',
              defaultValue: '1234',
            }
          );
        if (!tempPassword) {
          setRestoringId('');
          return false;
        }
        if (tempPassword.trim().length < 4) {
          setMessage('Temporary password must be at least 4 characters.');
          setMessageType('error');
          setRestoringId('');
          return false;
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
        return false;
      }

      const nextEntries = removeArchiveEntry(entry.id);
      setEntries(nextEntries);
      setSelectedIds((prev) => prev.filter((id) => id !== entry.id));
      setMessage(`${entry.name || 'Item'} restored successfully.`);
      setMessageType('success');
      return true;
    } catch (error) {
      console.error('Restore failed:', error);
      setMessage('Unable to restore right now. Please check backend connection.');
      setMessageType('error');
      return false;
    } finally {
      setRestoringId('');
    }
  };

  const handleRestoreSelected = async () => {
    if (selectedIds.length === 0) return;
    const selectedEntries = visibleEntries.filter((entry) => selectedIds.includes(entry.id));
    if (selectedEntries.length === 0) return;

    const confirmed = await askConfirm(
      `Restore ${selectedEntries.length} selected archived item(s)?`,
      { title: 'Restore Selected' }
    );
    if (!confirmed) return;

    let restoredCount = 0;
    for (const entry of selectedEntries) {
      const ok = await restoreEntry(entry, { skipConfirm: true, defaultUserPassword: '1234' });
      if (ok) restoredCount += 1;
    }

    if (restoredCount > 0) {
      setMessage(`${restoredCount} archived item(s) restored successfully.`);
      setMessageType('success');
    }
  };

  const handleClearAll = async () => {
    const confirmed = await askConfirm(
      'Are you sure you want to clear all archived items?',
      { title: 'Clear Archive', tone: 'danger' }
    );
    if (!confirmed) return;
    clearArchiveEntries();
    setEntries([]);
    setSelectedIds([]);
    setMessage('Archive cleared.');
    setMessageType('success');
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) return;
    const confirmed = await askConfirm(
      `Delete ${selectedIds.length} selected archived item(s)? This cannot be undone.`,
      { title: 'Delete Selected', tone: 'danger' }
    );
    if (!confirmed) return;

    const nextEntries = removeArchiveEntries(selectedIds);
    setEntries(nextEntries);
    setSelectedIds([]);
    setMessage('Selected archived items were deleted.');
    setMessageType('success');
  };

  const getDeletedByLabel = (entry) => {
    const by = entry?.deletedBy;
    if (!by) return 'Unknown';
    return by.name || by.email || by.id || 'Unknown';
  };

  return (
    <div className="manage-section">
      {/* Custom Confirm Dialog */}
      <ConfirmDialog
        open={dialog.open}
        title={dialog.title}
        message={dialog.message}
        tone={dialog.tone}
        confirmLabel="OK"
        cancelLabel="Cancel"
        onConfirm={dialog.onConfirm}
        onCancel={handleCancel}
      />

      {/* Custom Input Dialog (replaces window.prompt) */}
      <InputDialog
        open={inputDlg.open}
        title={inputDlg.title}
        label={inputDlg.label}
        placeholder={inputDlg.placeholder}
        defaultValue={inputDlg.defaultValue}
        onConfirm={inputDlg.onConfirm}
        onCancel={handleInputCancel}
      />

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
            className="btn-primary"
            onClick={handleRestoreSelected}
            disabled={selectedIds.length === 0}
          >
            Restore Selected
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

      <div style={{ marginBottom: 14 }}>
        <input
          type="text"
          className="search-input"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`Search ${activeCategory === 'all' ? 'archive items' : `${activeCategory}s`
            } by name...`}
          style={{
            width: '100%',
            maxWidth: 460,
            padding: '10px 12px',
            borderRadius: 8,
            border: '1px solid #d1d5db',
            fontSize: 14,
            background: '#fff',
          }}
        />
      </div>

      {visibleEntries.length === 0 ? (
        <div className="settings-note">
          {searchQuery.trim() ? 'No matching archived names found.' : 'No archived records yet.'}
        </div>
      ) : (
        <div className="customers-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 52 }}>Select</th>
                <th>Type</th>
                <th>Name</th>
                <th>Deleted By</th>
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
                  <td>{getDeletedByLabel(entry)}</td>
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
