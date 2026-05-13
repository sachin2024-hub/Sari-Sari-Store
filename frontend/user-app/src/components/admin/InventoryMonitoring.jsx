import { useEffect, useMemo, useCallback, useState } from 'react';
import { API_URL } from '../../utils/constants.js';
import '../../styles/admin/ManageProducts.css';
import { t } from '../../i18n/appStrings.js';

export default function InventoryMonitoring({ language = 'English' }) {
  const tr = (key) => t(key, language);
  const [products, setProducts] = useState([]);
  const [lowStockAlertEnabled, setLowStockAlertEnabled] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [salesSummary, setSalesSummary] = useState({ transactionCount: 0, totalRevenue: 0, totalDiscount: 0 });
  const [salesRows, setSalesRows] = useState([]);
  const pageSize = 15;
  const [page, setPage] = useState(1);

  const fetchProducts = useCallback(async () => {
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
  }, []);

  const fetchSalesAnalytics = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/sales?period=monthly`);
      const data = await res.json();
      if (data.ok) {
        setSalesRows(data.sales || []);
        setSalesSummary(data.summary || { transactionCount: 0, totalRevenue: 0, totalDiscount: 0 });
      }
    } catch {
      // Keep inventory usable even if sales analytics endpoint fails
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    fetchSalesAnalytics();
  }, [fetchProducts, fetchSalesAnalytics]);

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

  const handleRefreshAll = () => {
    fetchProducts();
    fetchSalesAnalytics();
  };

  const lowStock = products.filter((p) => (parseInt(p.stock_quantity) || 0) <= (parseInt(p.reorder_point) || 10));
  const outOfStock = products.filter((p) => (parseInt(p.stock_quantity) || 0) <= 0);
  const averageSale = salesSummary.transactionCount
    ? Number(salesSummary.totalRevenue || 0) / Number(salesSummary.transactionCount || 1)
    : 0;

  const stockByProduct = useMemo(() => {
    const top = [...products]
      .map((p) => ({
        name: p.name || 'Unnamed',
        stock: parseInt(p.stock_quantity) || 0,
      }))
      .sort((a, b) => b.stock - a.stock)
      .slice(0, 6);

    const max = Math.max(1, ...top.map((x) => x.stock));
    return top.map((item) => ({
      ...item,
      widthPct: Math.max(6, Math.round((item.stock / max) * 100)),
    }));
  }, [products]);

  const revenueByDay = useMemo(() => {
    const formatter = new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric' });
    const dayMap = new Map();
    const today = new Date();

    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      d.setHours(0, 0, 0, 0);
      dayMap.set(d.toISOString().slice(0, 10), {
        key: d.toISOString().slice(0, 10),
        label: formatter.format(d),
        value: 0,
      });
    }

    for (const sale of salesRows) {
      const key = String(sale.created_at || '').slice(0, 10);
      if (!dayMap.has(key)) continue;
      const row = dayMap.get(key);
      row.value += Number(sale.total_amount || 0);
    }

    const rows = Array.from(dayMap.values());
    const max = Math.max(1, ...rows.map((r) => r.value));
    return rows.map((r) => ({
      ...r,
      heightPct: Math.max(10, Math.round((r.value / max) * 100)),
    }));
  }, [salesRows]);



  const totalPages = Math.max(1, Math.ceil(products.length / pageSize));
  const paginatedProducts = products.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="manage-section">
      <div className="section-header">
        <h3>{tr('inventory_title')}</h3>
        <button type="button" className="btn-secondary" onClick={handleRefreshAll} disabled={loading}>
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

      <div
        className="inventory-analytics"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div style={{ border: '1px solid #e5e7eb', background: '#fff', borderRadius: 12, padding: 16 }}>
          <h4 style={{ margin: 0, fontSize: 16, color: '#1f2937' }}>Purchase Analytics (Last 30 Days)</h4>
          <p style={{ margin: '6px 0 12px', fontSize: 13, color: '#6b7280' }}>
            Track purchases, revenue, and average transaction value.
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
            <div style={{ background: '#eef2ff', borderRadius: 10, padding: '8px 10px', minWidth: 110 }}>
              <div style={{ fontSize: 12, color: '#4338ca' }}>Purchases</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#312e81' }}>{salesSummary.transactionCount}</div>
            </div>
            <div style={{ background: '#ecfeff', borderRadius: 10, padding: '8px 10px', minWidth: 110 }}>
              <div style={{ fontSize: 12, color: '#0f766e' }}>Revenue</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#134e4a' }}>
                ₱{Number(salesSummary.totalRevenue || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div style={{ background: '#fef3c7', borderRadius: 10, padding: '8px 10px', minWidth: 110 }}>
              <div style={{ fontSize: 12, color: '#92400e' }}>Avg / Purchase</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#78350f' }}>
                ₱{Number(averageSale).toLocaleString('en-PH', { minimumFractionDigits: 2 })}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 120, marginTop: 8 }}>
            {revenueByDay.map((d) => (
              <div key={d.key} style={{ flex: 1, textAlign: 'center' }}>
                <div
                  title={`${d.label}: ₱${d.value.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`}
                  style={{
                    width: '100%',
                    height: `${d.heightPct}%`,
                    minHeight: 10,
                    borderRadius: 8,
                    background: 'linear-gradient(180deg, #6366f1 0%, #8b5cf6 100%)',
                  }}
                />
                <div style={{ fontSize: 11, color: '#6b7280', marginTop: 6 }}>{d.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ border: '1px solid #e5e7eb', background: '#fff', borderRadius: 12, padding: 16 }}>
          <h4 style={{ margin: 0, fontSize: 16, color: '#1f2937' }}>Inventory Distribution</h4>
          <p style={{ margin: '6px 0 12px', fontSize: 13, color: '#6b7280' }}>
            Current stock levels for top products.
          </p>
          {stockByProduct.length === 0 ? (
            <div style={{ fontSize: 13, color: '#9ca3af' }}>No products yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
              {stockByProduct.map((item, idx) => {
                const colors = [
                  'linear-gradient(90deg,#34d399 0%,#10b981 100%)',
                  'linear-gradient(90deg,#60a5fa 0%,#3b82f6 100%)',
                  'linear-gradient(90deg,#f472b6 0%,#ec4899 100%)',
                  'linear-gradient(90deg,#fb923c 0%,#f97316 100%)',
                  'linear-gradient(90deg,#a78bfa 0%,#7c3aed 100%)',
                  'linear-gradient(90deg,#facc15 0%,#eab308 100%)',
                ];
                return (
                  <div
                    key={item.name}
                    title={`${item.name}: ${item.stock} units`}
                    style={{ display: 'flex', alignItems: 'center', gap: 10 }}
                  >
                    {/* Product name label */}
                    <div style={{
                      width: 90,
                      fontSize: 12,
                      color: '#374151',
                      fontWeight: 600,
                      textAlign: 'right',
                      flexShrink: 0,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}>
                      {item.name}
                    </div>
                    {/* Horizontal bar */}
                    <div style={{ flex: 1, background: '#f3f4f6', borderRadius: 6, overflow: 'hidden', height: 22 }}>
                      <div
                        style={{
                          width: `${item.widthPct}%`,
                          height: '100%',
                          borderRadius: 6,
                          background: colors[idx % colors.length],
                          transition: 'width 0.5s ease',
                        }}
                      />
                    </div>
                    {/* Stock count label */}
                    <div style={{ width: 36, fontSize: 12, fontWeight: 700, color: '#374151', flexShrink: 0 }}>
                      {item.stock}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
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
                    <td>
                      <div style={{ minWidth: 80, fontSize: 13, fontWeight: 700, color: '#374151' }}>
                        {stock} units
                      </div>
                    </td>
                    <td>{reorder}</td>
                    <td>{p.unit || 'piece'}</td>
                    <td><span style={statusStyle}>{status}</span></td>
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
