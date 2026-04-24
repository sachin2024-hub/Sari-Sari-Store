import { useState } from 'react'
import { register } from '../services/authService.js'
import '../styles/RegisterForm.css'







export default function RegisterForm({ onSwitchToLogin, onRegisterSuccess, disabled = false }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone_number, setPhoneNumber] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState(''); // 'success' or 'error'
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setMessageType('');
    setFieldErrors({});

    const nextErrors = {};
    if (!name.trim()) nextErrors.name = 'Full Name is required';
    if (!email.trim()) nextErrors.email = 'Email is required';
    if (!password.trim()) nextErrors.password = 'Password is required';
    if (!confirmPassword.trim()) nextErrors.confirmPassword = 'Confirm Password is required';
    if (password && confirmPassword && password !== confirmPassword) {
      nextErrors.password = 'Passwords do not match';
      nextErrors.confirmPassword = 'Passwords do not match';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setMessage('Please fix highlighted fields.');
      setMessageType('error');
      setLoading(false);
      return;
    }

    // Client-side validation
    if (password !== confirmPassword) {
      setFieldErrors({
        password: 'Passwords do not match',
        confirmPassword: 'Passwords do not match',
      });
      setMessage('Passwords do not match');
      setMessageType('error');
      setLoading(false);
      return;
    }

    if (password.length < 4) {
      setFieldErrors({
        password: 'Minimum 4 characters',
        confirmPassword: 'Minimum 4 characters',
      });
      setMessage('Password must be at least 4 characters');
      setMessageType('error');
      setLoading(false);
      return;
    }

    try {
      const data = await register(name, email, password, confirmPassword, phone_number);
      setMessage(data.message || 'Registration successful!');
      setMessageType('success');
      
      // If user data is returned, pass it to parent
      if (data.user && onRegisterSuccess) {
        onRegisterSuccess(data.user);
      } else {
        // Clear form on success if no auto-redirect
        setName('');
        setEmail('');
        setPassword('');
        setConfirmPassword('');
        setPhoneNumber('');
      }
    } catch (error) {
      console.error('Register error:', error);
      const msg = (error.message || '').toLowerCase();
      if (msg.includes('email')) {
        setFieldErrors((prev) => ({ ...prev, email: 'Email is invalid or already used' }));
      }
      if (msg.includes('name')) {
        setFieldErrors((prev) => ({ ...prev, name: 'Name is invalid' }));
      }
      if (msg.includes('password')) {
        setFieldErrors((prev) => ({ ...prev, password: 'Password is invalid' }));
      }
      setMessage(error.message || 'Unable to connect to server. Please try again.');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="register-container">
      <div className="register-card">
        <div className="register-header">
          <h1 className="register-title">Create Account</h1>
          <p className="register-subtitle">Sign up to get started</p>
        </div>

        <form className="register-form" onSubmit={handleRegister}>
          <div className="form-group">
            <label htmlFor="name" className="form-label">
              Full Name <span className="required-asterisk">*</span>
            </label>
            <input
              id="name"
              className={`form-input ${fieldErrors.name ? 'input-error' : ''}`}
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
              }}
              placeholder="Enter your full name"
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="email" className="form-label">
              Email <span className="required-asterisk">*</span>
            </label>
            <input
              id="email"
              className={`form-input ${fieldErrors.email ? 'input-error' : ''}`}
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
              }}
              placeholder="Enter your email"
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password" className="form-label">
              Password <span className="required-asterisk">*</span>
            </label>
            <div className="password-wrapper">
              <input
                id="password"
                className={`form-input ${fieldErrors.password ? 'input-error' : ''}`}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
                }}
                placeholder="Enter your password"
                required
                disabled={loading}
                minLength={4}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                disabled={loading}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                    <line x1="1" y1="1" x2="23" y2="23"></line>
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                )}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword" className="form-label">
              Confirm Password <span className="required-asterisk">*</span>
            </label>
            <div className="password-wrapper">
              <input
                id="confirmPassword"
                className={`form-input ${fieldErrors.confirmPassword ? 'input-error' : ''}`}
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (fieldErrors.confirmPassword) {
                    setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                  }
                }}
                placeholder="Confirm your password"
                required
                disabled={loading}
                minLength={4}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                disabled={loading}
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                    <line x1="1" y1="1" x2="23" y2="23"></line>
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                )}
              </button>
            </div>
          </div>
          
          <div className="form-group">
            <label htmlFor="phone_number" className="form-label">Phone Number</label>
           <input 
           id="phone_number"
           type="text"
           className="form-input"
           value={phone_number}
           onChange={(e) => setPhoneNumber(e.target.value)}
           placeholder="Enter your phone number"
           disabled={loading}
            />
          </div>






          <button 
            className={`register-button ${loading ? 'loading' : ''}`} 
            type="submit" 
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner"></span>
                <span>Creating account...</span>
              </>
            ) : (
              'Sign Up'
            )}
          </button>
        </form>

        {message && (
          <div className={`message ${messageType}`}>
            <span className="message-icon">
              {messageType === 'success' ? '✓' : '✕'}
            </span>
            <span>{message}</span>
          </div>
        )}

        {onSwitchToLogin && (
          <div className="switch-form">
            <p>Already have an account? 
              <button 
                type="button" 
                className="switch-link"
                onClick={onSwitchToLogin}
                disabled={loading}
              >
                Sign In
              </button>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

