import { useState } from 'react'
import ConfirmDialog from './ConfirmDialog.jsx'
import '../../styles/admin/AdminDashboard.css'
import ManageProducts from './ManageProducts.jsx'
import ManageCustomers from './ManageCustomers.jsx'
import ManageUsers from './ManageUsers.jsx'
import InventoryMonitoring from './InventoryMonitoring.jsx'
import SalesReports from './SalesReports.jsx'
import AdminOverview from './AdminOverview.jsx'
import AdminSettings from './AdminSettings.jsx'
import AdminArchive from './AdminArchive.jsx'
import { t } from '../../i18n/appStrings.js'

export default function AdminDashboard({ user, onLogout, language = 'English', onLanguageChange }) {
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const tr = (key) => t(key, language);

  const handleLogoutClick = () => setShowLogoutConfirm(true);
  const handleLogoutConfirm = () => { setShowLogoutConfirm(false); onLogout(); };
  const handleLogoutCancel = () => setShowLogoutConfirm(false);

  const mainMenuItems = [
    { id: 'dashboard', label: tr('nav_dashboard'), icon: '📊' },
    { id: 'products', label: tr('nav_manage_products'), icon: '📦' },
    { id: 'customers', label: tr('nav_manage_customers'), icon: '👥' },
    { id: 'users', label: tr('nav_manage_users'), icon: '👤' },
    { id: 'inventory', label: tr('nav_inventory_monitoring'), icon: '📊' },
    { id: 'reports', label: tr('nav_sales_reports'), icon: '📈' },
  ];

  const settingsMenuItems = [
    { id: 'settings', label: tr('nav_settings'), icon: '⚙️' },
    { id: 'archive', label: 'Archive', icon: '🗂️' },
  ];

  const menuItems = [...mainMenuItems, ...settingsMenuItems];

  const renderContent = () => {
    switch (activeMenu) {
      case 'dashboard':
        return <AdminOverview user={user} onNavigate={setActiveMenu} language={language} />;
      case 'settings':
        return <AdminSettings user={user} onLanguageChange={onLanguageChange} />;
      case 'archive':
        return <AdminArchive />;
      case 'products':
        return <ManageProducts language={language} currentUser={user} />;
      case 'customers':
        return <ManageCustomers language={language} currentUser={user} />;
      case 'users':
        return <ManageUsers currentUser={user} language={language} />;
      case 'inventory':
        return <InventoryMonitoring language={language} />;
      case 'reports':
        return <SalesReports language={language} />;
      default:
        return <ManageProducts language={language} currentUser={user} />;
    }
  };

  const toggleSidebar = () => {
    setCollapsed(!collapsed);
  };

  return (
    <div className={`admin-dashboard-container ${collapsed ? 'collapsed' : ''}`}>
      {/* Sidebar */}
      <div className="admin-sidebar">
        <div className="sidebar-header">
          <h1 className="store-logo">🏪 Sari-Sari Store</h1>
          <p className="store-subtitle">Inventory System</p>
        </div>

        <div className="user-info">
          <div className="user-avatar-large">
            {user?.name?.charAt(0).toUpperCase() || 'A'}
          </div>
          <div className="user-details">
            <p className="user-name">{user?.name || 'Admin'}</p>
            <p className="user-role">{tr('role_administrator')}</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <p className="nav-section-title">Main</p>
            {mainMenuItems.map((item) => (
              <button
                key={item.id}
                className={`nav-item ${activeMenu === item.id ? 'active' : ''}`}
                onClick={() => setActiveMenu(item.id)}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
              </button>
            ))}
          </div>

          <div className="nav-divider" />

          <div className="nav-section">
            <p className="nav-section-title">Settings</p>
            {settingsMenuItems.map((item) => (
              <button
                key={item.id}
                className={`nav-item ${activeMenu === item.id ? 'active' : ''}`}
                onClick={() => setActiveMenu(item.id)}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
              </button>
            ))}
          </div>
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
        className={`admin-sidebar-toggle ${collapsed ? 'collapsed' : ''}`}
        onClick={toggleSidebar}
        aria-label={collapsed ? 'Show sidebar' : 'Hide sidebar'}
      >
        {collapsed ? '▶' : '◀'}
      </button>

      {/* Main Content */}
      <div className="admin-main-content">
        <div className="content-header">
          <h2 className="page-title">
            {menuItems.find(item => item.id === activeMenu)?.icon}{' '}
            {menuItems.find(item => item.id === activeMenu)?.label}
          </h2>
          <div className="header-actions">
            <span className="welcome-text">{tr('welcome_user')}, {user?.name || 'Admin'}!</span>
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

