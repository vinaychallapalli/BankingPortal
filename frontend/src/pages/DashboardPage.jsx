import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { getUserProfile, getAccountInfo, updateProfile } from '../api/dashboard';
import { checkPin, createPin, updatePin, deposit, withdraw, fundTransfer, getTransactions, sendStatement } from '../api/account';
import { changePassword, logout as apiLogout } from '../api/auth';
import { getAdminUsers, getAdminAccounts, lookupUser, updateAccountStatus } from '../api/admin';
import countries from '../constants/countries';

export default function DashboardPage() {
  const { signout, isAdmin } = useAuth();
  const [section, setSection] = useState('home');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [profile, setProfile] = useState(null);
  const [account, setAccount] = useState(null);
  const [txns, setTxns] = useState([]);
  const [pinExists, setPinExists] = useState(null);

  const [adminUsers, setAdminUsers] = useState([]);
  const [adminAccounts, setAdminAccounts] = useState([]);
  const [adminLookup, setAdminLookup] = useState(null);
  const [graphGroupBy, setGraphGroupBy] = useState('day');

  const toStr = (v) => typeof v === 'string' ? v : v?.message || v?.msg || JSON.stringify(v);
  const showMsg = (msg) => { setMessage(toStr(msg)); setError(''); };
  const showErr = (msg) => { setError(toStr(msg)); setMessage(''); };

  const loadDashboard = useCallback(async () => {
    try {
      const [pRes, aRes] = await Promise.all([getUserProfile(), getAccountInfo()]);
      const pData = typeof pRes.data === 'string' ? JSON.parse(pRes.data) : pRes.data;
      const aData = typeof aRes.data === 'string' ? JSON.parse(aRes.data) : aRes.data;
      setProfile(pData);
      setAccount(aData);
    } catch {
      showErr('Failed to load dashboard');
    }
  }, []);

  const loadTxns = useCallback(async () => {
    try {
      const res = await getTransactions();
      const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
      setTxns(Array.isArray(data) ? data : []);
    } catch {
      showErr('Failed to load transactions');
    }
  }, []);

  const loadPinStatus = useCallback(async () => {
    try {
      const res = await checkPin();
      setPinExists(res.data.includes('has been created'));
    } catch {
      setPinExists(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  useEffect(() => {
    if (section === 'transactions') loadTxns();
    if (section === 'pin') loadPinStatus();
    if (section === 'statement' && txns.length === 0) loadTxns();
  }, [section, loadTxns, loadPinStatus, txns.length]);

  const graphData = useMemo(() => {
    if (txns.length === 0) return [];
    const groups = new Map();
    if (graphGroupBy === 'hour') {
      for (let h = 0; h < 24; h++) {
        const key = `${String(h).padStart(2, '0')}:00`;
        groups.set(key, { label: key, inflow: 0, outflow: 0, sortKey: h });
      }
    }
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
    [...txns].sort((a, b) => a.transactionDate - b.transactionDate).forEach((txn) => {
      const d = new Date(txn.transactionDate);
      const txnDay = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      let key, sortKey;
      if (graphGroupBy === 'hour') {
        if (txnDay !== today) return;
        key = `${String(d.getHours()).padStart(2, '0')}:00`;
        sortKey = d.getHours();
      } else if (graphGroupBy === 'day') {
        key = `${d.getDate()} ${d.toLocaleString('en', { month: 'short' })}`;
        sortKey = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      } else if (graphGroupBy === 'week') {
        const start = new Date(d);
        start.setDate(d.getDate() - d.getDay());
        key = `${start.getDate()} ${start.toLocaleString('en', { month: 'short' })}`;
        sortKey = `${start.getFullYear()}-${String(start.getMonth()+1).padStart(2,'0')}-${String(start.getDate()).padStart(2,'0')}`;
      } else if (graphGroupBy === 'month') {
        key = d.toLocaleString('en', { month: 'short' }) + ' ' + d.getFullYear();
        sortKey = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
      } else {
        key = String(d.getFullYear());
        sortKey = key;
      }
      if (!groups.has(key)) groups.set(key, { label: key, inflow: 0, outflow: 0, sortKey });
      const g = groups.get(key);
      const type = (txn.transactionType || '').toUpperCase();
      if (type === 'CASH_DEPOSIT' || type === 'CASH_CREDIT') {
        g.inflow += Math.abs(txn.amount);
      } else {
        g.outflow += Math.abs(txn.amount);
      }
    });
    return Array.from(groups.values()).sort((a, b) => a.sortKey < b.sortKey ? -1 : 1);
  }, [txns, graphGroupBy]);

  const handleLogout = async () => {
    try { await apiLogout(); } catch { /* ignore API errors */ }
    signout();
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = Object.fromEntries(fd.entries());
    try {
      await updateProfile(data);
      showMsg('Profile updated successfully');
      loadDashboard();
    } catch (err) { showErr(err.response?.data || 'Update failed'); }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await changePassword(fd.get('currentPassword'), fd.get('newPassword'));
      showMsg('Password changed successfully');
      e.target.reset();
    } catch (err) { showErr(err.response?.data || 'Password change failed'); }
  };

  const handlePinSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const password = fd.get('pinPassword');
    const newPin = fd.get('pinNewPin');
    try {
      if (pinExists) {
        const oldPin = fd.get('pinOldPin');
        const res = await updatePin(oldPin, newPin, password);
        showMsg(res.data.msg || res.data);
      } else {
        const res = await createPin(newPin, password);
        showMsg(res.data.msg || res.data);
      }
      loadPinStatus();
    } catch (err) { showErr(err.response?.data || 'PIN operation failed'); }
  };

  const handleDeposit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const res = await deposit(fd.get('depositPin'), parseFloat(fd.get('depositAmount')));
      showMsg(res.data.msg || res.data);
      loadDashboard();
    } catch (err) { showErr(err.response?.data || 'Deposit failed'); }
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const res = await withdraw(fd.get('withdrawPin'), parseFloat(fd.get('withdrawAmount')));
      showMsg(res.data.msg || res.data);
      loadDashboard();
    } catch (err) { showErr(err.response?.data || 'Withdrawal failed'); }
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const res = await fundTransfer(fd.get('transferTarget'), parseFloat(fd.get('transferAmount')), fd.get('transferPin'));
      showMsg(res.data.msg || res.data);
      loadDashboard();
    } catch (err) { showErr(err.response?.data || 'Transfer failed'); }
  };

  const handleSendStatement = async () => {
    try {
      const res = await sendStatement();
      const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
      showMsg(data.message || 'Statement sent');
    } catch (err) { showErr(err.response?.data || 'Failed to send statement'); }
  };

  const loadAdminUsers = async () => {
    try {
      const res = await getAdminUsers();
      const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
      setAdminUsers(Array.isArray(data) ? data : []);
    } catch { showErr('Failed to load users'); }
  };

  const loadAdminAccounts = async () => {
    try {
      const res = await getAdminAccounts();
      const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
      setAdminAccounts(Array.isArray(data) ? data : []);
    } catch { showErr('Failed to load accounts'); }
  };

  const handleAdminLookup = async () => {
    const acct = document.getElementById('adminLookupAccount')?.value;
    if (!acct) return;
    try {
      const res = await lookupUser(acct);
      const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
      setAdminLookup(data);
    } catch { showErr('User not found'); }
  };

  const handleAdminStatus = async () => {
    const acct = document.getElementById('adminStatusAccount')?.value;
    const status = document.getElementById('adminStatusSelect')?.value;
    if (!acct) return;
    try {
      const res = await updateAccountStatus(acct, status);
      const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
      showMsg(data.message || 'Status updated');
    } catch (err) { showErr(err.response?.data || 'Update failed'); }
  };

  const navItems = [
    { id: 'home', label: 'Dashboard' },
    { id: 'profile', label: 'Profile' },
    { id: 'pin', label: 'PIN Management' },
    { id: 'deposit', label: 'Deposit' },
    { id: 'withdraw', label: 'Withdraw' },
    { id: 'transfer', label: 'Fund Transfer' },
    { id: 'transactions', label: 'Transactions' },
    { id: 'statement', label: 'Send Statement' },
    ...(isAdmin ? [{ id: 'admin', label: 'Admin Panel' }] : []),
  ];

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header"><h2>Banking Portal</h2></div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <a key={item.id} href="#" className={`nav-item${section === item.id ? ' active' : ''}`} onClick={(e) => { e.preventDefault(); setSection(item.id); setMessage(''); setError(''); }}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button className="btn btn-logout" onClick={handleLogout}>Logout</button>
        </div>
      </aside>

      <main className="main-content">
        {(message || error) && (
          <div className={`message ${message ? 'success' : 'error'}`} style={{ display: 'block' }}>
            {message || error}
          </div>
        )}

        {section === 'home' && profile && account && (
          <section className="section active">
            <h1>Dashboard</h1>
            <div className="cards-grid">
              <div className="info-card"><h3>Account Balance</h3><div className="balance-amount">₹{account.balance?.toFixed(2)}</div></div>
              <div className="info-card"><h3>Account Number</h3><div className="info-value">{account.accountNumber}</div></div>
              <div className="info-card"><h3>Account Type</h3><div className="info-value">{account.accountType}</div></div>
              <div className="info-card"><h3>Branch / IFSC</h3><div className="info-value">{account.branch} / {account.ifscCode}</div></div>
            </div>
            <div className="detail-card">
              <h2>Personal Info</h2>
              <div className="detail-grid">
                <div><span className="label">Name</span><span>{profile.name}</span></div>
                <div><span className="label">Email</span><span>{profile.email}</span></div>
                <div><span className="label">Phone</span><span>{profile.phoneNumber}</span></div>
                <div><span className="label">Address</span><span>{profile.address}</span></div>
              </div>
            </div>
          </section>
        )}

        {section === 'profile' && (
          <section className="section active">
            <h1>Update Profile</h1>
            <div className="detail-card">
              <form onSubmit={handleUpdateProfile}>
                <div className="form-group">
                  <label htmlFor="pName">Full Name</label>
                  <input type="text" id="pName" name="name" className="form-control" defaultValue={profile?.name} required />
                </div>
                <div className="form-group">
                  <label htmlFor="pEmail">Email</label>
                  <input type="email" id="pEmail" name="email" className="form-control" defaultValue={profile?.email} required />
                </div>
                <div className="form-group">
                  <label htmlFor="pPassword">Password (current or new)</label>
                  <input type="password" id="pPassword" name="password" className="form-control" required />
                </div>
                <div className="form-row">
                  <div className="form-group half">
                    <label htmlFor="pCountryCode">Country Code</label>
                    <select id="pCountryCode" name="countryCode" className="form-control" defaultValue={profile?.countryCode} required>
                      {countries.map((c) => (<option key={c.code} value={c.code}>{c.label}</option>))}
                    </select>
                  </div>
                  <div className="form-group half">
                    <label htmlFor="pPhone">Phone Number</label>
                    <input type="text" id="pPhone" name="phoneNumber" className="form-control" defaultValue={profile?.phoneNumber} required />
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="pAddress">Address</label>
                  <input type="text" id="pAddress" name="address" className="form-control" defaultValue={profile?.address} required />
                </div>
                <button type="submit" className="btn btn-primary">Update Profile</button>
              </form>
            </div>

            <div className="detail-card" style={{ marginTop: '20px' }}>
              <h2>Change Password</h2>
              <form onSubmit={handleChangePassword}>
                <div className="form-group">
                  <label htmlFor="currentPassword">Current Password</label>
                  <input type="password" id="currentPassword" name="currentPassword" className="form-control" required />
                </div>
                <div className="form-group">
                  <label htmlFor="newPassword">New Password</label>
                  <input type="password" id="newPassword" name="newPassword" className="form-control" required placeholder="Min 8 chars, upper, lower, digit, special char" />
                </div>
                <button type="submit" className="btn btn-primary">Change Password</button>
              </form>
            </div>
          </section>
        )}

        {section === 'pin' && (
          <section className="section active">
            <h1>PIN Management</h1>
            <div className="info-card" style={{ marginBottom: '20px' }}>
              <h3>PIN Status</h3>
              <p id="pinStatusText">{pinExists === null ? 'Checking...' : pinExists ? 'PIN has been created for this account' : 'PIN has not been created for this account'}</p>
            </div>
            <div className="detail-card">
              <h2>{pinExists ? 'Update PIN' : 'Create PIN'}</h2>
              <form onSubmit={handlePinSubmit}>
                {pinExists && (
                  <div className="form-group">
                    <label htmlFor="pinOldPin">Old PIN</label>
                    <input type="password" id="pinOldPin" name="pinOldPin" className="form-control" maxLength="4" required />
                  </div>
                )}
                <div className="form-group">
                  <label htmlFor="pinPassword">Account Password</label>
                  <input type="password" id="pinPassword" name="pinPassword" className="form-control" required />
                </div>
                <div className="form-group">
                  <label htmlFor="pinNewPin">New PIN (4 digits)</label>
                  <input type="password" id="pinNewPin" name="pinNewPin" className="form-control" maxLength="4" required />
                </div>
                <button type="submit" className="btn btn-primary">{pinExists ? 'Update PIN' : 'Create PIN'}</button>
              </form>
            </div>
          </section>
        )}

        {section === 'deposit' && (
          <section className="section active">
            <h1>Deposit Cash</h1>
            <div className="detail-card">
              <form onSubmit={handleDeposit}>
                <div className="form-group">
                  <label htmlFor="depositAccount">Account Number</label>
                  <input type="text" id="depositAccount" name="depositAccount" className="form-control" defaultValue={account?.accountNumber} required />
                </div>
                <div className="form-group">
                  <label htmlFor="depositPin">PIN</label>
                  <input type="password" id="depositPin" name="depositPin" className="form-control" maxLength="4" required />
                </div>
                <div className="form-group">
                  <label htmlFor="depositAmount">Amount</label>
                  <input type="number" id="depositAmount" name="depositAmount" className="form-control" min="1" step="0.01" required />
                </div>
                <button type="submit" className="btn btn-primary">Deposit</button>
              </form>
            </div>
          </section>
        )}

        {section === 'withdraw' && (
          <section className="section active">
            <h1>Withdraw Cash</h1>
            <div className="detail-card">
              <form onSubmit={handleWithdraw}>
                <div className="form-group">
                  <label htmlFor="withdrawAccount">Account Number</label>
                  <input type="text" id="withdrawAccount" name="withdrawAccount" className="form-control" defaultValue={account?.accountNumber} required />
                </div>
                <div className="form-group">
                  <label htmlFor="withdrawPin">PIN</label>
                  <input type="password" id="withdrawPin" name="withdrawPin" className="form-control" maxLength="4" required />
                </div>
                <div className="form-group">
                  <label htmlFor="withdrawAmount">Amount</label>
                  <input type="number" id="withdrawAmount" name="withdrawAmount" className="form-control" min="1" step="0.01" required />
                </div>
                <button type="submit" className="btn btn-primary">Withdraw</button>
              </form>
            </div>
          </section>
        )}

        {section === 'transfer' && (
          <section className="section active">
            <h1>Fund Transfer</h1>
            <div className="detail-card">
              <form onSubmit={handleTransfer}>
                <div className="form-group">
                  <label htmlFor="transferSource">Source Account</label>
                  <input type="text" id="transferSource" name="transferSource" className="form-control" defaultValue={account?.accountNumber} required />
                </div>
                <div className="form-group">
                  <label htmlFor="transferTarget">Target Account</label>
                  <input type="text" id="transferTarget" name="transferTarget" className="form-control" required />
                </div>
                <div className="form-group">
                  <label htmlFor="transferAmount">Amount</label>
                  <input type="number" id="transferAmount" name="transferAmount" className="form-control" min="1" step="0.01" required />
                </div>
                <div className="form-group">
                  <label htmlFor="transferPin">PIN</label>
                  <input type="password" id="transferPin" name="transferPin" className="form-control" maxLength="4" required />
                </div>
                <button type="submit" className="btn btn-primary">Transfer</button>
              </form>
            </div>
          </section>
        )}

        {section === 'transactions' && (
          <section className="section active">
            <h1>Transaction History</h1>
            <div className="detail-card">
              <button className="btn btn-secondary" style={{ marginBottom: '15px' }} onClick={loadTxns}>Refresh</button>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Type</th>
                      <th>Amount</th>
                      <th>Source</th>
                      <th>Target</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {txns.length === 0 ? (
                      <tr><td colSpan="6" style={{ textAlign: 'center' }}>No transactions yet</td></tr>
                    ) : (
                      txns.map((txn) => (
                        <tr key={txn.id}>
                          <td>{txn.id}</td>
                          <td>{txn.transactionType}</td>
                          <td>₹{txn.amount?.toFixed(2)}</td>
                          <td>{txn.sourceAccountNumber}</td>
                          <td>{txn.targetAccountNumber || '--'}</td>
                          <td>{new Date(txn.transactionDate).toLocaleString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {section === 'statement' && (
          <section className="section active">
            <h1>Transaction Chart</h1>
            <div className="detail-card">
              <div className="graph-controls">
                {['hour', 'day', 'week', 'month', 'year'].map((u) => (
                  <button key={u} className={`btn ${graphGroupBy === u ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setGraphGroupBy(u)}>{u}</button>
                ))}
              </div>
              {graphData.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#888', padding: '40px 0' }}>No transactions to display</p>
              ) : (
                <div className="graph-container">
                  <div style={{ display: 'flex', gap: '20px', justifyContent: 'center', marginBottom: '6px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 500 }}>
                      <span style={{ width: '18px', height: '4px', borderRadius: '2px', background: '#2ecc71', display: 'inline-block' }}></span> Inflow
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 500 }}>
                      <span style={{ width: '18px', height: '4px', borderRadius: '2px', background: '#e74c3c', display: 'inline-block' }}></span> Outflow
                    </span>
                  </div>
                  <svg key={graphGroupBy} viewBox="0 0 700 250" className="graph-svg">
                    {(() => {
                      const w = 700, h = 250, pad = { top: 20, right: 20, bottom: 30, left: 60 };
                      const plotW = w - pad.left - pad.right;
                      const plotH = h - pad.top - pad.bottom;
                      const allVals = graphData.flatMap((d) => [d.inflow, d.outflow]);
                      const maxVal = Math.max(...allVals, 1);
                      const yTicks = 5;
                      const yStep = Math.max(Math.ceil(maxVal / yTicks / 100) * 100, 100);
                      const yMax = yStep * yTicks;
                      const xStep = plotW / (graphData.length - 1 || 1);
                      const getPoints = (field) => graphData.map((d, i) => ({
                        x: pad.left + i * xStep,
                        y: pad.top + plotH - (d[field] / yMax) * plotH,
                      }));
                      const inflowPts = getPoints('inflow');
                      const outflowPts = getPoints('outflow');
                      const toLineD = (pts) => pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
                      const toAreaD = (pts) => toLineD(pts) + ` L${pts[pts.length-1].x},${pad.top + plotH} L${pts[0].x},${pad.top + plotH} Z`;
                      return <>
                        {Array.from({ length: yTicks + 1 }, (_, i) => {
                          const yVal = yStep * i;
                          const yY = pad.top + plotH - (yVal / yMax) * plotH;
                          return (
                            <g key={i}>
                              <line x1={pad.left} y1={yY} x2={w - pad.right} y2={yY} stroke="#e8e8e8" strokeWidth="1" />
                              <text x={pad.left - 8} y={yY + 4} textAnchor="end" fontSize="11" fill="#888">₹{yVal}</text>
                            </g>
                          );
                        })}
                        <defs>
                          <linearGradient id="inflowGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#2ecc71" stopOpacity="0.3" />
                            <stop offset="100%" stopColor="#2ecc71" stopOpacity="0.02" />
                          </linearGradient>
                          <linearGradient id="outflowGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#e74c3c" stopOpacity="0.3" />
                            <stop offset="100%" stopColor="#e74c3c" stopOpacity="0.02" />
                          </linearGradient>
                        </defs>
                        {/* Inflow line */}
                        <path d={toAreaD(inflowPts)} fill="url(#inflowGrad)" />
                        <path d={toLineD(inflowPts)} fill="none" stroke="#2ecc71" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                        {inflowPts.map((p, i) => (
                          <g key={'in'+i}>
                            <circle cx={p.x} cy={p.y} r="4" fill="#2ecc71" stroke="white" strokeWidth="2" />
                            <text x={p.x} y={p.y - 12} textAnchor="middle" fontSize="10" fontWeight="600" fill="#27ae60">₹{graphData[i].inflow.toFixed(0)}</text>
                          </g>
                        ))}
                        {/* Outflow line */}
                        <path d={toAreaD(outflowPts)} fill="url(#outflowGrad)" />
                        <path d={toLineD(outflowPts)} fill="none" stroke="#e74c3c" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                        {outflowPts.map((p, i) => (
                          <g key={'out'+i}>
                            <circle cx={p.x} cy={p.y} r="4" fill="#e74c3c" stroke="white" strokeWidth="2" />
                            <text x={p.x} y={p.y - 12} textAnchor="middle" fontSize="10" fontWeight="600" fill="#c0392b">₹{graphData[i].outflow.toFixed(0)}</text>
                          </g>
                        ))}
                        {graphData.map((d, i) => (
                          <text key={'l'+i} x={pad.left + i * xStep} y={pad.top + plotH + 18} textAnchor="middle" fontSize="10" fill="#666">{d.label}</text>
                        ))}
                      </>;
                    })()}
                  </svg>
                </div>
              )}
            </div>
            <h1 style={{ marginTop: '30px' }}>Send Bank Statement</h1>
            <div className="detail-card">
              <p style={{ marginBottom: '15px', color: '#666' }}>A bank statement will be sent to your registered email address.</p>
              <button className="btn btn-primary" onClick={handleSendStatement}>Send Statement</button>
            </div>
          </section>
        )}

        {section === 'admin' && isAdmin && (
          <section className="section active">
            <h1>Admin Panel</h1>

            <div className="admin-tabs" style={{ marginBottom: '20px' }}>
              {['Admin Users', 'Admin Accounts', 'Admin Lookup', 'Admin Status'].map((tab) => {
                const id = tab.toLowerCase().replace(' ', '-');
                return (
                  <button key={id} className="admin-tab active" onClick={(e) => {
                    document.querySelectorAll('.admin-section').forEach((el) => el.style.display = 'none');
                    document.getElementById(id) && (document.getElementById(id).style.display = 'block');
                  }}>
                    {tab.replace('Admin ', '')}
                  </button>
                );
              })}
            </div>

            <div id="admin-users" className="admin-section" style={{ display: 'block' }}>
              <div className="detail-card">
                <h2>All Users</h2>
                <button className="btn btn-secondary" style={{ marginBottom: '15px' }} onClick={loadAdminUsers}>Refresh</button>
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr><th>Name</th><th>Email</th><th>Phone</th><th>Country</th><th>Role</th><th>Account</th></tr>
                    </thead>
                    <tbody>
                      {adminUsers.length === 0 ? (
                        <tr><td colSpan="6" style={{ textAlign: 'center' }}>Click refresh to load</td></tr>
                      ) : (
                        adminUsers.map((u, i) => (
                          <tr key={i}>
                            <td>{u.name}</td><td>{u.email}</td><td>{u.phoneNumber}</td>
                            <td>{u.countryCode}</td><td>{u.role}</td><td>{u.accountNumber}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div id="admin-accounts" className="admin-section" style={{ display: 'none' }}>
              <div className="detail-card">
                <h2>All Accounts</h2>
                <button className="btn btn-secondary" style={{ marginBottom: '15px' }} onClick={loadAdminAccounts}>Refresh</button>
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr><th>Account</th><th>Type</th><th>Balance</th><th>Status</th><th>Branch</th><th>IFSC</th></tr>
                    </thead>
                    <tbody>
                      {adminAccounts.length === 0 ? (
                        <tr><td colSpan="6" style={{ textAlign: 'center' }}>Click refresh to load</td></tr>
                      ) : (
                        adminAccounts.map((a, i) => (
                          <tr key={i}>
                            <td>{a.accountNumber}</td><td>{a.accountType}</td>
                            <td>₹{a.balance?.toFixed(2)}</td><td>{a.accountStatus}</td>
                            <td>{a.branch}</td><td>{a.ifscCode}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div id="admin-lookup" className="admin-section" style={{ display: 'none' }}>
              <div className="detail-card">
                <h2>Lookup User by Account Number</h2>
                <div className="form-row">
                  <div className="form-group" style={{ flex: 1 }}>
                    <input type="text" id="adminLookupAccount" className="form-control" placeholder="Enter account number" />
                  </div>
                  <div className="form-group">
                    <button className="btn btn-primary" onClick={handleAdminLookup}>Search</button>
                  </div>
                </div>
                {adminLookup && (
                  <div style={{ marginTop: '15px' }}>
                    <pre>{JSON.stringify(adminLookup, null, 2)}</pre>
                  </div>
                )}
              </div>
            </div>

            <div id="admin-status" className="admin-section" style={{ display: 'none' }}>
              <div className="detail-card">
                <h2>Update Account Status</h2>
                <div className="form-row">
                  <div className="form-group" style={{ flex: 1 }}>
                    <input type="text" id="adminStatusAccount" className="form-control" placeholder="Account number" />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <select id="adminStatusSelect" className="form-control">
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="INACTIVE">INACTIVE</option>
                      <option value="SUSPENDED">SUSPENDED</option>
                      <option value="CLOSED">CLOSED</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <button className="btn btn-primary" onClick={handleAdminStatus}>Update</button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
