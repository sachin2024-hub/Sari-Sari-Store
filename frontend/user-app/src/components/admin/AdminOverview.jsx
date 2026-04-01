import { useEffect, useMemo, useState } from 'react';
import { API_URL } from '../../utils/constants.js';
import { t } from '../../i18n/appStrings.js';

function formatMoney(value) {
  const n = Number(value || 0);
  return `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleString('en-PH', { dateStyle: 'short', timeStyle: 'short' });
}

export default function AdminOverview({ user, onNavigate, language = 'English' }) {
  const [products, setProducts] = useState([]);
  const [monthlySummary, setMonthlySummary] = useState({
    transactionCount: 0,
    totalRevenue: 0,
    totalDiscount: 0,
  });
  const [dailySales, setDailySales] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const tr = (key) => t(key, language);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');

      try {
        const [pRes, mRes, dRes] = await Promise.all([
          fetch(`${API_URL}/api/products`),
          fetch(`${API_URL}/api/sales?period=monthly`),
          fetch(`${API_URL}/api/sales?period=daily`),
        ]);

        const pData = await pRes.json();
        const mData = await mRes.json();
        const dData = await dRes.json();

        if (pData.ok) setProducts(pData.products || []);
        if (mData.ok) setMonthlySummary(mData.summary || { transactionCount: 0, totalRevenue: 0, totalDiscount: 0 });
        if (dData.ok) setDailySales(dData.sales || []);
      } catch (e) {
        console.error('AdminOverview load error:', e);
        setError('Unable to load dashboard data. Please check backend/API URL.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const lowStockProducts = useMemo(() => {
    return (products || []).filter((p) => {
      const threshold = p.reorder_point || 10;
      return Number(p.stock_quantity || 0) <= Number(threshold);
    });
  }, [products]);

  const recentTransactions = dailySales.slice(0, 5);

  return (
    <div className="manage-section">
      <div className="section-header">
        <h3>Dashboard</h3>
        <div className="header-buttons">
          <button type="button" className="btn-secondary" onClick={() => onNavigate?.('products')}>
            {tr('overview_manage_products')}
          </button>
          <button type="button" className="btn-secondary" onClick={() => onNavigate?.('inventory')}>
            {tr('overview_inventory')}
          </button>
          <button type="button" className="btn-secondary" onClick={() => onNavigate?.('reports')}>
            {tr('overview_reports')}
          </button>
          <button type="button" className="btn-secondary" onClick={() => onNavigate?.('settings')}>
            {tr('overview_settings')}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="placeholder-content">{tr('overview_loading_dashboard')}</div>
      ) : error ? (
        <div className="error-state">{error}</div>
      ) : (
        <>
          <div className="overview-stats-grid">
            <div className="overview-stat-card overview-stat-revenue">
              <div className="overview-stat-label">{tr('overview_total_revenue_30d')}</div>
              <div className="overview-stat-value">{formatMoney(monthlySummary.totalRevenue)}</div>
            </div>
            <div className="overview-stat-card overview-stat-transactions">
              <div className="overview-stat-label">{tr('overview_transactions')}</div>
              <div className="overview-stat-value">{monthlySummary.transactionCount}</div>
            </div>
            <div className="overview-stat-card overview-stat-lowstock">
              <div className="overview-stat-label">{tr('overview_low_stock_products')}</div>
              <div className="overview-stat-value">{lowStockProducts.length}</div>
            </div>
          </div>

          <div className="overview-two-col">
            <div className="overview-col">
              <div className="overview-card">
                <h4 className="overview-card-title">{tr('overview_recent_transactions')}</h4>
                {recentTransactions.length === 0 ? (
                  <div className="empty-state">{tr('overview_no_transactions_today')}</div>
                ) : (
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Transaction #</th>
                        <th>Date</th>
                        <th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentTransactions.map((s) => (
                        <tr key={s.id}>
                          <td>{s.transaction_number}</td>
                          <td>{formatDate(s.created_at)}</td>
                          <td style={{ fontWeight: 600 }}> {formatMoney(s.total_amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="overview-col">
              <div className="overview-card">
                <h4 className="overview-card-title">{tr('overview_low_stock_products')}</h4>
                {lowStockProducts.length === 0 ? (
                  <div className="empty-state">{tr('overview_all_products_good')}</div>
                ) : (
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Stock</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lowStockProducts.slice(0, 5).map((p) => (
                        <tr key={p.id}>
                          <td>{p.name}</td>
                          <td>{p.stock_quantity}</td>
                          <td>
                            <span className="status-badge low-stock">{tr('overview_low_stock')}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>

          <div style={{ marginTop: 24 }} />
          <div className="info-card">
            <div className="info-icon">💡</div>
            <div className="info-content">
              <h4>{tr('overview_welcome_back')}, {user?.name || 'Admin'} 👋</h4>
              <p>
                {tr('overview_tip')}
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

