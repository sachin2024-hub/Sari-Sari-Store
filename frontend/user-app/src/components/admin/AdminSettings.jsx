import { useMemo, useState, useEffect, useCallback } from 'react';
import { API_URL } from '../../utils/constants.js';
import '../../styles/admin/AdminDashboard.css';

export default function AdminSettings({ user }) {
  const [language, setLanguage] = useState('Cebuano');
  const [timezone, setTimezone] = useState('GMT+8 (Philippines)');
  const [storeName, setStoreName] = useState('Sari-Sari Store');
  const [storeAddress, setStoreAddress] = useState('123 Barangay St, Example City');

  const [lowStockAlert, setLowStockAlert] = useState(true);
  const [newOrderAlert, setNewOrderAlert] = useState(true);
  const [newUserAlert, setNewUserAlert] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  const applySettings = useCallback((s) => {
    if (!s) return;
    setLanguage(s.language ?? 'Cebuano');
    setTimezone(s.timezone ?? 'GMT+8 (Philippines)');
    setStoreName(s.store_name ?? 'Sari-Sari Store');
    setStoreAddress(s.store_address ?? '123 Barangay St, Example City');
    setLowStockAlert(Boolean(s.low_stock_alert));
    setNewOrderAlert(Boolean(s.new_order_alert));
    setNewUserAlert(Boolean(s.new_user_alert));
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setMessage('');
      try {
        const res = await fetch(`${API_URL}/api/settings`);
        const data = await res.json();
        if (cancelled) return;
        if (data.ok && data.settings) {
          applySettings(data.settings);
        } else {
          setMessage(data.message || 'Could not load settings');
          setMessageType('error');
        }
      } catch (e) {
        if (!cancelled) {
          setMessage('Cannot connect to server. Using defaults until the backend is running.');
          setMessageType('error');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [applySettings]);

  const canSave = useMemo(() => {
    return Boolean(language && timezone && storeName.trim().length > 0 && storeAddress.trim().length > 0);
  }, [language, timezone, storeName, storeAddress]);

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage('');
    setMessageType('');

    if (!canSave) {
      setMessage('Please fill in language, timezone, store name, and address.');
      setMessageType('error');
      return;
    }

    try {
      setSaving(true);
      const res = await fetch(`${API_URL}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          timezone,
          store_name: storeName.trim(),
          store_address: storeAddress.trim(),
          low_stock_alert: lowStockAlert,
          new_order_alert: newOrderAlert,
          new_user_alert: newUserAlert,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setMessage(data.message || 'Failed to save settings');
        setMessageType('error');
        return;
      }

      if (data.ok && data.settings) {
        applySettings(data.settings);
      }

      if (data.source === 'file' && data.message) {
        setMessage(`Saved. ${data.message}`);
        setMessageType('success');
      } else {
        setMessage('Settings saved successfully.');
        setMessageType('success');
      }
    } catch (err) {
      console.error(err);
      setMessage('Cannot reach server. Is the backend running on port 5000?');
      setMessageType('error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="manage-section">
      <div className="section-header">
        <h3>Settings</h3>
        <button type="submit" form="admin-settings-form" className="btn-primary" disabled={!canSave || loading || saving}>
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
      </div>

      {message && (
        <div className={`form-message ${messageType}`} style={{ marginBottom: 16 }}>
          {messageType === 'success' ? '✓' : '✕'} {message}
        </div>
      )}

      <form id="admin-settings-form" onSubmit={handleSave}>
        <fieldset disabled={loading} style={{ border: 'none', margin: 0, padding: 0 }}>
          <div className="settings-grid">
            <div className="settings-col">
              <div className="settings-field">
                <label>Language</label>
                <select value={language} onChange={(e) => setLanguage(e.target.value)}>
                  <option value="English">English</option>
                  <option value="Cebuano">Cebuano</option>
                  <option value="Filipino">Filipino</option>
                </select>
              </div>

              <div className="settings-field">
                <label>Timezone</label>
                <select value={timezone} onChange={(e) => setTimezone(e.target.value)}>
                  <option value="GMT+8 (Philippines)">GMT+8 (Philippines)</option>
                  <option value="GMT+0 (UTC)">GMT+0 (UTC)</option>
                  <option value="GMT+9">GMT+9</option>
                </select>
              </div>

              <div className="settings-field">
                <label>Store Information</label>
                <input value={storeName} onChange={(e) => setStoreName(e.target.value)} type="text" />
              </div>

              <div className="settings-field">
                <label>Address</label>
                <input value={storeAddress} onChange={(e) => setStoreAddress(e.target.value)} type="text" />
              </div>

              <div className="settings-note">
                Signed in as <strong>{user?.email || user?.name || 'Admin'}</strong>
              </div>
            </div>

            <div className="settings-col">
              <div className="settings-field">
                <label>Notification Settings</label>

                <div className="toggle-row">
                  <span>Low Stock Alert</span>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={lowStockAlert}
                      onChange={(e) => setLowStockAlert(e.target.checked)}
                    />
                    <span className="slider" />
                  </label>
                </div>

                <div className="toggle-row">
                  <span>New Order Alert</span>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={newOrderAlert}
                      onChange={(e) => setNewOrderAlert(e.target.checked)}
                    />
                    <span className="slider" />
                  </label>
                </div>

                <div className="toggle-row">
                  <span>New User Alert</span>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={newUserAlert}
                      onChange={(e) => setNewUserAlert(e.target.checked)}
                    />
                    <span className="slider" />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </fieldset>
      </form>

      {loading && (
        <p className="settings-note" style={{ marginTop: 8 }}>
          Loading settings…
        </p>
      )}
    </div>
  );
}
