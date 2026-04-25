import { useMemo, useState, useEffect, useCallback } from 'react';
import { API_URL } from '../../utils/constants.js';
import '../../styles/admin/AdminDashboard.css';
import { t } from '../../i18n/appStrings.js';
import { getLanguagePref, setLanguagePref } from '../../i18n/languagePrefs.js';

export default function AdminSettings({ user, onLanguageChange, allowStoreInfoEdit = true }) {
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
          const preferredLanguage = getLanguagePref(user, data.settings.language || 'English');
          setLanguage(preferredLanguage);
          onLanguageChange?.(preferredLanguage);
        } else {
          setMessage(data.message || 'Could not load settings');
          setMessageType('error');
        }
      } catch {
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
  }, [applySettings, onLanguageChange, user]);

  const canSave = useMemo(() => {
    return Boolean(language && storeName.trim().length > 0 && storeAddress.trim().length > 0);
  }, [language, storeName, storeAddress]);

  const tr = (key) => t(key, language);

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage('');
    setMessageType('');

    if (!canSave) {
      setMessage(tr('fill_required'));
      setMessageType('error');
      return;
    }

    // Language preference is per-user (local), not shared globally.
    setLanguagePref(user, language);
    onLanguageChange?.(language);

    try {
      setSaving(true);
      const res = await fetch(`${API_URL}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          timezone,
          store_name: allowStoreInfoEdit ? storeName.trim() : storeName,
          store_address: allowStoreInfoEdit ? storeAddress.trim() : storeAddress,
          low_stock_alert: lowStockAlert,
          new_order_alert: newOrderAlert,
          new_user_alert: newUserAlert,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setMessage(data.message || tr('cannot_connect'));
        setMessageType('error');
        return;
      }

      if (data.ok && data.settings) {
        applySettings(data.settings);
      }
      if (data.source === 'file' && data.message) {
        setMessage(`${tr('settings_saved_prefix')} ${data.message}`);
        setMessageType('success');
      } else {
        setMessage(tr('settings_saved_success'));
        setMessageType('success');
      }
    } catch (err) {
      console.error(err);
      setMessage(tr('cannot_connect'));
      setMessageType('error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="manage-section">
      <div className="section-header">
        <h3>{tr('settings_title')}</h3>
        <button type="submit" form="admin-settings-form" className="btn-primary" disabled={!canSave || loading || saving}>
          {saving ? tr('saving') : tr('save_changes')}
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
                <label>{tr('language_label')}</label>
                <select value={language} onChange={(e) => setLanguage(e.target.value)}>
                  <option value="English">English</option>
                  <option value="Cebuano">Cebuano</option>
                  <option value="Filipino">Filipino</option>
                </select>
              </div>

              <div className="settings-field">
                <label>{tr('store_information_label')}</label>
                <input
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  type="text"
                  disabled={!allowStoreInfoEdit}
                />
              </div>

              <div className="settings-field">
                <label>{tr('address_label')}</label>
                <input
                  value={storeAddress}
                  onChange={(e) => setStoreAddress(e.target.value)}
                  type="text"
                  disabled={!allowStoreInfoEdit}
                />
              </div>

              {!allowStoreInfoEdit && (
                <div className="settings-note">
                  Store Information and Address are admin-only fields.
                </div>
              )}

              <div className="settings-note">
                {tr('signed_in_as')} <strong>{user?.email || user?.name || 'Admin'}</strong>
              </div>
            </div>

            <div className="settings-col">
              <div className="settings-field">
                <label>{tr('notification_settings_label')}</label>

                <div className="toggle-row">
                  <span>{tr('low_stock_alert')}</span>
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
                  <span>{tr('new_order_alert')}</span>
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
                  <span>{tr('new_user_alert')}</span>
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
          {tr('loading_settings')}
        </p>
      )}
    </div>
  );
}
