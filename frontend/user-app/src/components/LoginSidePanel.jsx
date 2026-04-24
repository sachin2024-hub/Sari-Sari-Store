import { useState, useEffect } from 'react';
import LoginForm from './LoginForm.jsx';
import RegisterForm from './RegisterForm.jsx';
import '../styles/LoginSidePanel.css';

export default function LoginSidePanel({ isOpen, onClose, onLoginSuccess, onRegisterSuccess, hasAdmin }) {
  const [isLogin, setIsLogin] = useState(true);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  return (
    <>
      <div
        className={`login-panel-overlay ${isOpen ? 'visible' : ''}`}
        onClick={onClose}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
        role="button"
        tabIndex={0}
        aria-label="Close login panel"
      />
      <aside
        className={`login-side-panel ${isOpen ? 'open' : ''}`}
        role="dialog"
        aria-label="Login"
      >
        <div className="login-panel-header">
          <h2 className="login-panel-title">{isLogin ? 'Sign In' : 'Create Account'}</h2>
          <button
            type="button"
            className="login-panel-close"
            onClick={onClose}
            aria-label="Close"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="login-panel-body">
          {isLogin ? (
            <LoginForm
              onSwitchToRegister={() => setIsLogin(false)}
              onLoginSuccess={onLoginSuccess}
              showRegister={!hasAdmin}
            />
          ) : (
            <RegisterForm
              onSwitchToLogin={() => setIsLogin(true)}
              onRegisterSuccess={onRegisterSuccess}
              disabled={hasAdmin}
            />
          )}
        </div>
      </aside>
    </>
  );
}
