import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../api/auth';
import countries from '../constants/countries';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', email: '', password: '', countryCode: 'IN', phoneNumber: '', address: '',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleChange = (e) => setForm({ ...form, [e.target.id]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const res = await register(form);
      setMessage('Registration successful! Redirecting to login...');
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(err.response?.data || 'Registration failed');
    }
  };

  return (
    <div className="container">
      <div className="auth-card">
        <h1>Create Account</h1>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Full Name</label>
            <input type="text" id="name" className="form-control" value={form.name} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input type="email" id="email" className="form-control" value={form.email} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input type="password" id="password" className="form-control" value={form.password} onChange={handleChange} required placeholder="Min 8 chars, upper, lower, digit, special char" />
          </div>
          <div className="form-row">
            <div className="form-group half">
              <label htmlFor="countryCode">Country Code</label>
              <select id="countryCode" className="form-control" value={form.countryCode} onChange={handleChange} required>
                {countries.map((c) => (
                  <option key={c.code} value={c.code}>{c.label}</option>
                ))}
              </select>
            </div>
            <div className="form-group half">
              <label htmlFor="phoneNumber">Phone Number</label>
              <input type="text" id="phoneNumber" className="form-control" value={form.phoneNumber} onChange={handleChange} required />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="address">Address</label>
            <input type="text" id="address" className="form-control" value={form.address} onChange={handleChange} required />
          </div>
          <button type="submit" className="btn btn-primary btn-block">Register</button>
        </form>
        {message && <div className="message success">{message}</div>}
        {error && <div className="message error">{error}</div>}
        <p className="auth-link">Already have an account? <Link to="/login">Login here</Link></p>
        <p className="auth-link"><Link to="/">Back to Home</Link></p>
      </div>
    </div>
  );
}
