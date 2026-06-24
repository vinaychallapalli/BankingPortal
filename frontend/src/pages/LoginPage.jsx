import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { login, generateOtp, verifyOtp, passwordResetSendOtp, passwordResetVerifyOtp, passwordReset } from '../api/auth';

export default function LoginPage() {
  const { signin } = useAuth();
  const [mode, setMode] = useState('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const showMsg = (msg) => { setMessage(msg); setError(''); };
  const showErr = (err) => { setError(err); setMessage(''); };

  const handleLogin = async (e) => {
    e.preventDefault();
    showMsg('');
    try {
      const res = await login(identifier, password);
      const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
      signin(data.token, data.role);
    } catch (err) {
      showErr(err.response?.data || 'Login failed');
    }
  };

  const handleOtpGenerate = async (e) => {
    e.preventDefault();
    showMsg('');
    try {
      const res = await generateOtp(identifier);
      const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
      showMsg(data.message || 'OTP sent');
      setMode('otp-verify');
    } catch (err) {
      showErr(err.response?.data || 'Failed to send OTP');
    }
  };

  const handleOtpVerify = async (e) => {
    e.preventDefault();
    showMsg('');
    try {
      const res = await verifyOtp(identifier, otp);
      const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
      signin(data.token, data.role);
    } catch (err) {
      showErr(err.response?.data || 'OTP verification failed');
    }
  };

  const handlePwdResetSendOtp = async (e) => {
    e.preventDefault();
    showMsg('');
    try {
      const res = await passwordResetSendOtp(identifier);
      const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
      showMsg(data.message || 'OTP sent');
      setMode('pwd-reset-otp');
    } catch (err) {
      showErr(err.response?.data || 'Failed to send OTP');
    }
  };

  const handlePwdResetVerifyOtp = async (e) => {
    e.preventDefault();
    showMsg('');
    try {
      const res = await passwordResetVerifyOtp(identifier, otp);
      const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
      setResetToken(data.passwordResetToken);
      showMsg('OTP verified. Set your new password.');
      setMode('pwd-reset-new');
    } catch (err) {
      showErr(err.response?.data || 'OTP verification failed');
    }
  };

  const handlePwdReset = async (e) => {
    e.preventDefault();
    showMsg('');
    try {
      const res = await passwordReset(identifier, resetToken, newPassword);
      const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
      showMsg(data.message || 'Password reset successfully');
      setTimeout(() => { setMode('login'); setIdentifier(''); setPassword(''); setOtp(''); setNewPassword(''); }, 2000);
    } catch (err) {
      showErr(err.response?.data || 'Password reset failed');
    }
  };

  return (
    <div className="login-page">
      <div className="container">
        <div className="auth-card">
        <h1>{mode === 'login' ? 'Login' : mode.startsWith('otp') ? 'OTP Login' : 'Password Reset'}</h1>

        {mode === 'login' && (
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label htmlFor="identifier">Account Number / Email / Phone</label>
              <input type="text" id="identifier" className="form-control" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required />
            </div>
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input type="password" id="password" className="form-control" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary btn-block">Login</button>
          </form>
        )}

        {mode === 'otp-send' && (
          <form onSubmit={handleOtpGenerate}>
            <div className="form-group">
              <label htmlFor="otpIdentifier">Account Number / Email / Phone</label>
              <input type="text" id="otpIdentifier" className="form-control" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary btn-block">Send OTP</button>
          </form>
        )}

        {mode === 'otp-verify' && (
          <form onSubmit={handleOtpVerify}>
            <p style={{ marginBottom: '15px', color: '#666' }}>OTP sent to {identifier}</p>
            <div className="form-group">
              <label htmlFor="otpCode">Enter OTP</label>
              <input type="text" id="otpCode" className="form-control" value={otp} onChange={(e) => setOtp(e.target.value)} maxLength="6" required />
            </div>
            <button type="submit" className="btn btn-primary btn-block">Verify OTP</button>
          </form>
        )}

        {mode === 'pwd-reset-send' && (
          <form onSubmit={handlePwdResetSendOtp}>
            <div className="form-group">
              <label htmlFor="pwdIdentifier">Account Number / Email / Phone</label>
              <input type="text" id="pwdIdentifier" className="form-control" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary btn-block">Send Reset OTP</button>
          </form>
        )}

        {mode === 'pwd-reset-otp' && (
          <form onSubmit={handlePwdResetVerifyOtp}>
            <p style={{ marginBottom: '15px', color: '#666' }}>OTP sent to {identifier}</p>
            <div className="form-group">
              <label htmlFor="pwdOtp">Enter OTP</label>
              <input type="text" id="pwdOtp" className="form-control" value={otp} onChange={(e) => setOtp(e.target.value)} maxLength="6" required />
            </div>
            <button type="submit" className="btn btn-primary btn-block">Verify OTP</button>
          </form>
        )}

        {mode === 'pwd-reset-new' && (
          <form onSubmit={handlePwdReset}>
            <div className="form-group">
              <label htmlFor="newPassword">New Password</label>
              <input type="password" id="newPassword" className="form-control" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required placeholder="Min 8 chars, upper, lower, digit, special char" />
            </div>
            <button type="submit" className="btn btn-primary btn-block">Reset Password</button>
          </form>
        )}

        {message && <div className="message success">{message}</div>}
        {error && <div className="message error">{error}</div>}

        <div className="auth-links">
          <p className="auth-link"><a href="#" onClick={(e) => { e.preventDefault(); setMode('pwd-reset-send'); setMessage(''); setError(''); }}>Forgot Password?</a></p>
          <p className="auth-link">Don't have an account? <Link to="/register">Register here</Link></p>
          <p className="auth-link"><Link to="/">Back to Home</Link></p>
        </div>
        </div>
      </div>
    </div>
  );
}
