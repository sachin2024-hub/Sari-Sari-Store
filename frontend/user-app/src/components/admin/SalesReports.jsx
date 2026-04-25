import { useState, useEffect, useCallback } from 'react';
import { API_URL } from '../../utils/constants.js';
import '../../styles/admin/ManageProducts.css';
import { t } from '../../i18n/appStrings.js';

export default function SalesReports({ language = 'English' }) {
  const tr = (key) => t(key, language);
  const [period, setPeriod] = useState('monthly');
  const [sales, setSales] = useState([]);
  const [summary, setSummary] = useState({ transactionCount: 0, totalRevenue: 0, totalDiscount: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showDiscountModal, setShowDiscountModal] = useState(false);
  const pageSize = 15;
  const [page, setPage] = useState(1);

  const fetchSales = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch(`${API_URL}/api/sales?period=${period}`);
      const data = await res.json();

      if (data.ok) {
        setSales(data.sales || []);
        setSummary(data.summary || { transactionCount: 0, totalRevenue: 0, totalDiscount: 0 });
        setPage(1);
      } else {
        setError(data.message || 'Failed to load sales');
      }
    } catch (err) {
      console.error('Error fetching sales:', err);
      setError('Cannot connect to server. Please check if backend is running.');
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchSales();
  }, [fetchSales]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleString('en-PH', { dateStyle: 'short', timeStyle: 'short' });
  };

  const periodLabel = { daily: 'Today', weekly: 'Last 7 Days', monthly: 'Last 30 Days' };

  const totalPages = Math.max(1, Math.ceil(sales.length / pageSize));
  const paginatedSales = sales.slice((page - 1) * pageSize, page * pageSize);

  const discountBreakdown = (() => {
    const byCustomer = {};
    for (const s of sales) {
      const discount = Number(s.discount_amount || 0);
      if (!discount) continue;

      const customerId = s.customer_id || 'none';
      if (!byCustomer[customerId]) {
        const name = s.customers?.name || (customerId === 'none' ? 'Walk-in / Guest' : 'Unknown Customer');
        const phone = s.customers?.phone_number || '';
        byCustomer[customerId] = {
          customerId,
          name,
          phone,
          totalDiscount: 0,
          transactions: 0,
        };
      }
      byCustomer[customerId].totalDiscount += discount;
      byCustomer[customerId].transactions += 1;
    }
    return Object.values(byCustomer).sort((a, b) => b.totalDiscount - a.totalDiscount);
  })();

  return (
    <div className="manage-section">
      <div className="section-header">
        <h3>{tr('sales_reports_title')}</h3>
        <div className="header-buttons" style={{ display: 'flex', gap: 8 }}>
          {['daily', 'weekly', 'monthly'].map((p) => (
            <button
              key={p}
              type="button"
              className={period === p ? 'btn-primary' : 'btn-secondary'}
              onClick={() => setPeriod(p)}
            >
              {p === 'daily' ? tr('daily_report') : p === 'weekly' ? tr('weekly_report') : tr('monthly_report')}
            </button>
          ))}
        </div>
      </div>

      <div className="info-card">
        <div className="info-icon">📈</div>
        <div className="info-content">
          <h4>Sales Analytics</h4>
          <p>
            View detailed sales reports, track revenue, and analyze sales trends for your Sari-Sari store.
          </p>
        </div>
      </div>

      {/* Summary */}
      <div className="sales-summary" style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
        <div className="summary-card" style={{ flex: 1, minWidth: 160, padding: 20, borderRadius: 12, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: '#fff' }}>
          <div style={{ fontSize: 14, opacity: 0.9 }}>Total Revenue ({periodLabel[period]})</div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>₱{Number(summary.totalRevenue).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
        </div>
        <div className="summary-card" style={{ flex: 1, minWidth: 140, padding: 20, borderRadius: 12, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
          <div style={{ fontSize: 14, color: '#166534', fontWeight: 600 }}>Transactions</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: '#166534' }}>{summary.transactionCount}</div>
        </div>
        <button
          type="button"
          className="summary-card"
          style={{ flex: 1, minWidth: 140, padding: 20, borderRadius: 12, background: '#fef3c7', border: '1px solid #fde68a', textAlign: 'left', cursor: summary.totalDiscount ? 'pointer' : 'default' }}
          onClick={() => {
            if (summary.totalDiscount) {
              setShowDiscountModal(true);
            }
          }}
        >
          <div style={{ fontSize: 14, color: '#92400e', fontWeight: 600 }}>Total Discount</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#92400e' }}>₱{Number(summary.totalDiscount).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
          <div style={{ fontSize: 12, color: '#92400e', marginTop: 4 }}>
            {summary.totalDiscount ? 'Click to view discount details' : 'No discounts in this period'}
          </div>
        </button>
      </div>

      {loading ? (
        <div className="loading-state">Loading sales report...</div>
      ) : error ? (
        <div className="error-state">{error}</div>
      ) : sales.length === 0 ? (
        <div className="empty-state">
          No sales in this period. Sales will appear here after cashier checkouts.
        </div>
      ) : (
      <div className="products-table-container">
          <h4 style={{ marginBottom: 12 }}>Recent Transactions</h4>
          <table className="data-table">
            <thead>
              <tr>
                <th>Transaction #</th>
                <th>Date</th>
                <th>Subtotal</th>
                <th>Discount</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {paginatedSales.map((s) => (
                <tr key={s.id}>
                  <td>{s.transaction_number}</td>
                  <td>{formatDate(s.created_at)}</td>
                  <td>₱{Number(s.subtotal || 0).toFixed(2)}</td>
                  <td>₱{Number(s.discount_amount || 0).toFixed(2)}</td>
                  <td style={{ fontWeight: 600 }}>₱{Number(s.total_amount || 0).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {sales.length > pageSize && (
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
        </div>
      )}
      {showDiscountModal && (
        <div
          className="modal-backdrop"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.4)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 50,
          }}
          onClick={() => setShowDiscountModal(false)}
        >
          <div
            className="modal-content"
            style={{
              background: '#fff',
              borderRadius: 12,
              padding: 24,
              maxWidth: 600,
              width: '90%',
              maxHeight: '80vh',
              overflowY: 'auto',
              boxShadow: '0 10px 25px rgba(15,23,42,0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h4 style={{ margin: 0 }}>Discounted Customers ({periodLabel[period]})</h4>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowDiscountModal(false)}
              >
                {tr('common_cancel')}
              </button>
            </div>
            {discountBreakdown.length === 0 ? (
              <div className="empty-state">No discounts were given in this period.</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Contact</th>
                    <th># of Transactions</th>
                    <th>Total Discount</th>
                  </tr>
                </thead>
                <tbody>
                  {discountBreakdown.map((c) => (
                    <tr key={c.customerId}>
                      <td>{c.name}</td>
                      <td>{c.phone || '—'}</td>
                      <td>{c.transactions}</td>
                      <td>₱{Number(c.totalDiscount).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
