import { useState, useEffect, useRef } from 'react'
import LandingPage from './components/LandingPage.jsx'
import LoginSidePanel from './components/LoginSidePanel.jsx'
import AdminDashboard from './components/admin/AdminDashboard.jsx'
import CashierDashboard from './components/cashier/CashierDashboard.jsx'
import { getLanguagePref } from './i18n/languagePrefs.js'
import './styles/AppLoadingOverlay.css'

const API_URL = 'http://localhost:5000';

export default function App() {
  const [user, setUser] = useState(null);
  const [showLoginPanel, setShowLoginPanel] = useState(false);
  const [hasAdmin, setHasAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(true);
  const [appLanguage, setAppLanguage] = useState(() => getLanguagePref(null, 'English'));
  const [transitioningToDashboard, setTransitioningToDashboard] = useState(false);
  const [loginProgress, setLoginProgress] = useState(0);
  const progressIntervalRef = useRef(null);

  const clearProgressInterval = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  };

  useEffect(() => {
    checkAdminExists();
    return () => clearProgressInterval();
  }, []);

  const checkAdminExists = async () => {
    try {
      const response = await fetch(`${API_URL}/api/auth/check-admin`);
      const data = await response.json();
      setHasAdmin(data.hasAdmin || false);
    } catch (error) {
      console.error('Error checking admin:', error);
      setHasAdmin(false);
    } finally {
      setCheckingAdmin(false);
    }
  };

  const startDashboardTransition = (userData, options = {}) => {
    clearProgressInterval();
    setShowLoginPanel(false);
    setTransitioningToDashboard(true);
    setLoginProgress(12);

    progressIntervalRef.current = setInterval(() => {
      setLoginProgress((prev) => {
        if (prev >= 92) return prev;
        return Math.min(92, prev + Math.max(2, Math.round((100 - prev) / 10)));
      });
    }, 70);

    setTimeout(() => {
      clearProgressInterval();
      setLoginProgress(100);
      setUser(userData);
      if (options.setHasAdmin) setHasAdmin(true);
      setAppLanguage(getLanguagePref(userData, 'English'));
      setTransitioningToDashboard(false);
    }, 900);
  };

  const handleLoginSuccess = (userData) => {
    startDashboardTransition(userData);
  };

  const handleRegisterSuccess = (userData) => {
    startDashboardTransition(userData, { setHasAdmin: true });
  };

  const handleLogout = () => {
    setUser(null);
    setAppLanguage(getLanguagePref(null, 'English'));
  };

  // If user is logged in, show appropriate dashboard based on role
  if (user) {
    if (user.role === 'admin') {
      return <AdminDashboard user={user} onLogout={handleLogout} language={appLanguage} onLanguageChange={setAppLanguage} />;
    } else {
      return <CashierDashboard user={user} onLogout={handleLogout} language={appLanguage} onLanguageChange={setAppLanguage} />;
    }
  }

  // Show loading while checking admin
  if (checkingAdmin) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        fontSize: '16px',
        color: '#6b7280'
      }}>
        Loading...
      </div>
    );
  }

  return (
    <>
      <LandingPage onOpenLogin={() => setShowLoginPanel(true)} language={appLanguage} />
      <LoginSidePanel
        isOpen={showLoginPanel}
        onClose={() => setShowLoginPanel(false)}
        onLoginSuccess={handleLoginSuccess}
        onRegisterSuccess={handleRegisterSuccess}
        hasAdmin={hasAdmin}
      />
      {transitioningToDashboard && (
        <div className="dashboard-loading-overlay" role="status" aria-live="polite">
          <div className="dashboard-loading-panel">
            <p className="dashboard-loading-title">Loading dashboard...</p>
            <div className="dashboard-loading-progress-track">
              <div
                className="dashboard-loading-progress-fill"
                style={{ width: `${Math.max(0, Math.min(100, loginProgress))}%` }}
              />
            </div>
            <p className="dashboard-loading-percent">{Math.round(loginProgress)}%</p>
          </div>
        </div>
      )}
    </>
  );
}