import { useState } from 'react'
import '../../styles/cashier/CashierDashboard.css'
import NewSale from './NewSale.jsx'
import ViewProducts from './ViewProducts.jsx'
import ViewSoldOut from './ViewSoldOut.jsx'
import ViewCustomers from './ViewCustomers.jsx'
import ViewDiscount from './ViewDiscount.jsx'
import AdminSettings from '../admin/AdminSettings.jsx'
import ConfirmDialog from '../admin/ConfirmDialog.jsx'
import { t } from '../../i18n/appStrings.js'

export default function CashierDashboard({ user, onLogout, language = 'English', onLanguageChange }) {
  const [activeMenu, setActiveMenu] = useState('new-sale');
  const [collapsed, setCollapsed] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const tr = (key) => t(key, language);

  const handleLogoutClick = () => setShowLogoutConfirm(true);
  const handleLogoutConfirm = () => { setShowLogoutConfirm(false); onLogout(); };
  const handleLogoutCancel = () => setShowLogoutConfirm(false);

  const menuItems = [
    { id: 'new-sale', label: tr('nav_new_sale'), icon: '🛒' },
    { id: 'products', label: tr('nav_view_products_readonly'), icon: '📦' },
    { id: 'discount', label: tr('nav_view_discount_applied'), icon: '💸' },
    { id: 'customers', label: tr('nav_view_customers'), icon: '👥' },
    { id: 'settings', label: tr('nav_settings'), icon: '⚙️' },
  ];

  const renderContent = () => {
    switch (activeMenu) {
      case 'new-sale':
        return <NewSale user={user} language={language} />;
      case 'products':
        return <ViewProducts language={language} />;
      case 'discount':
        return <ViewDiscount language={language} />;
      case 'customers':
        return <ViewCustomers language={language} />;
      case 'settings':
        return <AdminSettings user={user} onLanguageChange={onLanguageChange} allowStoreInfoEdit={false} />;
      default:
        return <NewSale />;
    }
  };

  const toggleSidebar = () => {
    setCollapsed(!collapsed);
  };

  return (
    <div className={`cashier-dashboard-container ${collapsed ? 'collapsed' : ''}`}>
      {/* Sidebar */}
      <div className="cashier-sidebar">
        <div className="sidebar-header">
          <h1 className="store-logo">🏪 Sari-Sari Store</h1>
          <p className="store-subtitle">Cashier Portal</p>
        </div>

        <div className="user-info">
          <div className="user-avatar-large">
            {user?.name?.charAt(0).toUpperCase() || 'C'}
          </div>
          <div className="user-details">
            <p className="user-name">{user?.name || 'Cashier'}</p>
            <p className="user-role">{tr('role_cashier')}</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          {menuItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${activeMenu === item.id ? 'active' : ''}`}
              onClick={() => setActiveMenu(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button className="logout-btn" onClick={handleLogoutClick}>
            <span className="logout-icon">🚪</span>
            <span>{tr('nav_logout')}</span>
          </button>
        </div>
      </div>

      {/* Toggle button pinned on the edge */}
      <button
        type="button"
        className={`sidebar-toggle ${collapsed ? 'collapsed' : ''}`}
        onClick={toggleSidebar}
        aria-label={collapsed ? 'Show sidebar' : 'Hide sidebar'}
      >
        {collapsed ? '▶' : '◀'}
      </button>

      {/* Main Content */}
      <div className="cashier-main-content">
        <div className="content-header">
          <h2 className="page-title">
            {menuItems.find(item => item.id === activeMenu)?.icon}{' '}
            {menuItems.find(item => item.id === activeMenu)?.label}
          </h2>
          <div className="header-actions">
            <span className="welcome-text">{tr('welcome_user')}, {user?.name || 'Cashier'}!</span>
          </div>
        </div>

        <div className="content-body">
          {renderContent()}
        </div>
      </div>
      <ConfirmDialog
        open={showLogoutConfirm}
        title="Logout Confirmation"
        message="Are you sure you want to log out?"
        confirmLabel="Logout"
        cancelLabel="Cancel"
        tone="danger"
        onConfirm={handleLogoutConfirm}
        onCancel={handleLogoutCancel}
      />
    </div>
  );
}

