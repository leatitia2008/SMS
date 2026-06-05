import { useState, useEffect, useCallback } from 'react';
import './index.css';

const API = 'http://localhost:5000/api';
const ITEMS = ['Steel bars', 'Wheelbarrows', 'Ceramic tiles', 'Cement', 'Painting brush', 'Color Paint', 'Masonry nails', 'Iron sheets'];

const fetchJSON = (url, opts = {}) =>
  fetch(url, { credentials: 'include', headers: { 'Content-Type': 'application/json' }, ...opts }).then(r => r.json());

const emptyIn  = { itemName: ITEMS[0], description: '', quantityIn: '', supplierName: '', stockInDate: new Date().toISOString().slice(0, 10) };
const emptyOut = { itemName: ITEMS[0], quantityOut: '', stockOutDate: new Date().toISOString().slice(0, 10) };

const TAB_LABELS = { stockin: '📦 Stock In', stockout: '📤 Stock Out', report: '📊 Stock Report' };

export default function App() {
  const [user, setUser]           = useState(null);
  const [tab, setTab]             = useState('stockin');
  const [stockIn, setStockIn]     = useState([]);
  const [stockOut, setStockOut]   = useState([]);
  const [report, setReport]       = useState([]);
  const [search, setSearch]       = useState('');
  const [formIn, setFormIn]       = useState(emptyIn);
  const [formOut, setFormOut]     = useState(emptyOut);
  const [editInId, setEditInId]   = useState(null);
  const [editOutId, setEditOutId] = useState(null);
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [regData, setRegData]     = useState({ username: '', password: '', confirm: '' });
  const [regMsg, setRegMsg]       = useState({ text: '', ok: false });

  useEffect(() => {
    fetchJSON(`${API}/session`).then(d => d.user && setUser(d.user)).catch(() => {});
  }, []);

  const loadStockIn = useCallback(async () => {
    const d = await fetchJSON(`${API}/stockin?search=${search}`);
    setStockIn(Array.isArray(d) ? d : []);
  }, [search]);

  const loadStockOut = useCallback(async () => {
    const d = await fetchJSON(`${API}/stockout?search=${search}`);
    setStockOut(Array.isArray(d) ? d : []);
  }, [search]);

  const loadReport = async () => {
    const d = await fetchJSON(`${API}/reports/stock`);
    setReport(Array.isArray(d) ? d : []);
  };

  useEffect(() => {
    if (!user) return;
    if (tab === 'stockin') loadStockIn();
    else if (tab === 'stockout') loadStockOut();
    else if (tab === 'report') loadReport();
  }, [user, tab, search, loadStockIn, loadStockOut]);

  const handleLogin = async (e) => {
    e.preventDefault(); setLoginError('');
    const d = await fetchJSON(`${API}/login`, { method: 'POST', body: JSON.stringify(loginData) });
    if (d.success) setUser(d.user);
    else setLoginError(d.message || 'Invalid credentials');
  };

  const handleRegister = async (e) => {
    e.preventDefault(); setRegMsg({ text: '', ok: false });
    if (regData.password !== regData.confirm) return setRegMsg({ text: 'Passwords do not match', ok: false });
    if (regData.password.length < 6) return setRegMsg({ text: 'Password must be at least 6 characters', ok: false });
    const d = await fetchJSON(`${API}/register`, { method: 'POST', body: JSON.stringify({ username: regData.username, password: regData.password }) });
    if (d.success) {
      setRegMsg({ text: '✅ Account created! Redirecting to login...', ok: true });
      setRegData({ username: '', password: '', confirm: '' });
      setTimeout(() => setIsRegister(false), 1500);
    } else {
      setRegMsg({ text: d.message || 'Registration failed', ok: false });
    }
  };

  const handleLogout = async () => {
    await fetchJSON(`${API}/logout`, { method: 'POST' });
    setUser(null);
  };

  const handleStockInSubmit = async (e) => {
    e.preventDefault();
    const method = editInId ? 'PUT' : 'POST';
    const url = editInId ? `${API}/stockin/${editInId}` : `${API}/stockin`;
    await fetchJSON(url, { method, body: JSON.stringify(formIn) });
    setFormIn(emptyIn); setEditInId(null); loadStockIn();
  };

  const handleStockOutSubmit = async (e) => {
    e.preventDefault();
    const method = editOutId ? 'PUT' : 'POST';
    const url = editOutId ? `${API}/stockout/${editOutId}` : `${API}/stockout`;
    await fetchJSON(url, { method, body: JSON.stringify(formOut) });
    setFormOut(emptyOut); setEditOutId(null); loadStockOut();
  };

  const deleteStockIn = async (id) => {
    if (!confirm('Delete this record?')) return;
    await fetchJSON(`${API}/stockin/${id}`, { method: 'DELETE' }); loadStockIn();
  };

  const deleteStockOut = async (id) => {
    if (!confirm('Delete this record?')) return;
    await fetchJSON(`${API}/stockout/${id}`, { method: 'DELETE' }); loadStockOut();
  };

  const handlePrint = () => window.print();

  // ── LOGIN / REGISTER SCREEN ──────────────────────────────────────────────
  if (!user) {
    return (
      <div className="login-bg">
        <div className="login-card">
          <div style={{ textAlign: 'center', marginBottom: '0.5rem' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.3rem' }}>🏗️</div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#1e3a5f', marginBottom: '0.2rem' }}>DAB Enterprise LTD</h2>
            <p style={{ color: '#888', fontSize: '0.85rem', marginBottom: '1.5rem' }}>Store Management System</p>
          </div>

          {/* Toggle tabs */}
          <div style={{ display: 'flex', marginBottom: '1.5rem', borderRadius: '10px', overflow: 'hidden', border: '2px solid #e2e8f0' }} className="no-print">
            {[false, true].map(isReg => (
              <button key={String(isReg)} type="button"
                onClick={() => { setIsRegister(isReg); setLoginError(''); setRegMsg({ text: '', ok: false }); }}
                style={{ flex: 1, padding: '0.65rem', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '0.9rem', transition: 'all 0.2s',
                  background: isRegister === isReg ? 'linear-gradient(135deg,#6c63ff,#a855f7)' : '#f8fafc',
                  color: isRegister === isReg ? '#fff' : '#555' }}>
                {isReg ? '📝 Register' : '🔐 Login'}
              </button>
            ))}
          </div>

          {!isRegister ? (
            <form onSubmit={handleLogin}>
              {loginError && <div style={alertStyle('#ffeaea','#c0392b')}>{loginError}</div>}
              <label style={lbl}>Username</label>
              <input className="field-input" value={loginData.username} onChange={e => setLoginData({ ...loginData, username: e.target.value })} required placeholder="Enter username" />
              <label style={lbl}>Password</label>
              <input type="password" className="field-input" value={loginData.password} onChange={e => setLoginData({ ...loginData, password: e.target.value })} required placeholder="Enter password" />
              <button type="submit" className="form-btn form-btn-save" style={{ width: '100%', marginTop: '0.5rem' }}>🔐 Login</button>
            </form>
          ) : (
            <form onSubmit={handleRegister}>
              {regMsg.text && <div style={alertStyle(regMsg.ok ? '#eafaf1' : '#ffeaea', regMsg.ok ? '#27ae60' : '#c0392b')}>{regMsg.text}</div>}
              <label style={lbl}>Username</label>
              <input className="field-input" value={regData.username} onChange={e => setRegData({ ...regData, username: e.target.value })} required placeholder="Choose a username" />
              <label style={lbl}>Password</label>
              <input type="password" className="field-input" value={regData.password} onChange={e => setRegData({ ...regData, password: e.target.value })} required placeholder="Min. 6 characters" />
              <label style={lbl}>Confirm Password</label>
              <input type="password" className="field-input" value={regData.confirm} onChange={e => setRegData({ ...regData, confirm: e.target.value })} required placeholder="Repeat password" />
              <button type="submit" className="form-btn form-btn-save" style={{ width: '100%', marginTop: '0.5rem' }}>📝 Create Account</button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // ── MAIN APP ──────────────────────────────────────────────────────────────
  return (
    <div className="app-bg">
      {/* NAVBAR — logo left, all buttons right */}
      <nav className="rainbow-nav no-print">
        <span className="nav-logo">🏗️ DAB Enterprise LTD — SMS</span>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <button className={`nav-btn nav-btn-stockin ${tab === 'stockin' ? 'nav-btn-active' : ''}`}
            onClick={() => { setTab('stockin'); setSearch(''); }}>📦 Stock In</button>
          <button className={`nav-btn nav-btn-stockout ${tab === 'stockout' ? 'nav-btn-active' : ''}`}
            onClick={() => { setTab('stockout'); setSearch(''); }}>📤 Stock Out</button>
          <button className={`nav-btn nav-btn-report ${tab === 'report' ? 'nav-btn-active' : ''}`}
            onClick={() => { setTab('report'); setSearch(''); }}>📊 Stock Report</button>
          <button className="nav-btn nav-btn-print" onClick={handlePrint}>🖨️ Print</button>
          <span className="user-badge">👤 {user.username}</span>
          <button className="nav-btn nav-btn-logout" onClick={handleLogout}>🚪 Logout</button>
        </div>
      </nav>

      {/* PRINT HEADER — only visible when printing */}
      <div className="print-header">
        <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>DAB Enterprise LTD — Store Management System</h2>
        <p style={{ fontSize: '0.9rem', color: '#444' }}>{TAB_LABELS[tab]} &nbsp;|&nbsp; Printed: {new Date().toLocaleString()}</p>
      </div>

      <main style={{ padding: '1.5rem', maxWidth: '1300px', margin: '0 auto' }}>

        {/* ── STOCK IN ───────────────────────────────────────────────────── */}
        {tab === 'stockin' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px,330px) 1fr', gap: '1.5rem', alignItems: 'start' }}>
            <div className="rainbow-card no-print">
              <h3 className="section-title">{editInId ? '✏️ Edit Stock In' : '➕ Add Stock In'}</h3>
              <form onSubmit={handleStockInSubmit}>
                <label style={lbl}>Item Name</label>
                <select className="field-input" value={formIn.itemName} onChange={e => setFormIn({ ...formIn, itemName: e.target.value })}>
                  {ITEMS.map(i => <option key={i}>{i}</option>)}
                </select>
                <label style={lbl}>Description</label>
                <input className="field-input" value={formIn.description} onChange={e => setFormIn({ ...formIn, description: e.target.value })} placeholder="Optional description" />
                <label style={lbl}>Quantity In</label>
                <input type="number" min="1" className="field-input" value={formIn.quantityIn} onChange={e => setFormIn({ ...formIn, quantityIn: e.target.value })} required placeholder="e.g. 50" />
                <label style={lbl}>Supplier Name</label>
                <input className="field-input" value={formIn.supplierName} onChange={e => setFormIn({ ...formIn, supplierName: e.target.value })} required placeholder="e.g. Kigali Steel Ltd" />
                <label style={lbl}>Date</label>
                <input type="date" className="field-input" value={formIn.stockInDate} onChange={e => setFormIn({ ...formIn, stockInDate: e.target.value })} required />
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
                  <button type="submit" className={`form-btn ${editInId ? 'form-btn-update' : 'form-btn-save'}`}>
                    {editInId ? '💾 Update' : '✅ Save'}
                  </button>
                  {editInId && <button type="button" className="form-btn form-btn-cancel" onClick={() => { setEditInId(null); setFormIn(emptyIn); }}>✖ Cancel</button>}
                </div>
              </form>
            </div>

            <div className="rainbow-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3 className="section-title" style={{ marginBottom: 0 }}>📋 Stock In Records</h3>
                <input className="field-input no-print" placeholder="🔍 Search item or supplier..." style={{ margin: 0, width: '220px' }} value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={tbl}>
                  <thead>
                    <tr style={{ background: 'linear-gradient(135deg,#6c63ff,#a855f7)', color: '#fff' }}>
                      {['#', 'Item Name', 'Description', 'Qty In', 'Total Qty In', 'Supplier', 'Date', 'Recorded By', 'Actions'].map(h => (
                        <th key={h} style={th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {stockIn.length === 0 && <tr><td colSpan="9" style={empty}>No records found</td></tr>}
                    {stockIn.map((r, i) => (
                      <tr key={r.StockInID} className="table-row" style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={td}>{i + 1}</td>
                        <td style={{ ...td, fontWeight: 600 }}>{r.ItemName}</td>
                        <td style={td}>{r.Description || '—'}</td>
                        <td style={{ ...td, color: '#6c63ff', fontWeight: 700 }}>{r.QuantityIn}</td>
                        <td style={{ ...td, color: '#a855f7', fontWeight: 700 }}>{r.TotalQuantityIn}</td>
                        <td style={td}>{r.SupplierName}</td>
                        <td style={td}>{r.StockInDate?.slice(0, 10)}</td>
                        <td style={td}>{r.User_Name}</td>
                        <td style={{ ...td }} className="no-print">
                          <button className="action-btn btn-edit" onClick={() => { setEditInId(r.StockInID); setFormIn({ itemName: r.ItemName, description: r.Description || '', quantityIn: r.QuantityIn, supplierName: r.SupplierName, stockInDate: r.StockInDate?.slice(0, 10) }); }}>✏️ Edit</button>
                          <button className="action-btn btn-delete" onClick={() => deleteStockIn(r.StockInID)}>🗑️ Del</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── STOCK OUT ──────────────────────────────────────────────────── */}
        {tab === 'stockout' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px,330px) 1fr', gap: '1.5rem', alignItems: 'start' }}>
            <div className="rainbow-card no-print">
              <h3 className="section-title">{editOutId ? '✏️ Edit Stock Out' : '➕ Add Stock Out'}</h3>
              <form onSubmit={handleStockOutSubmit}>
                <label style={lbl}>Item Name</label>
                <select className="field-input" value={formOut.itemName} onChange={e => setFormOut({ ...formOut, itemName: e.target.value })}>
                  {ITEMS.map(i => <option key={i}>{i}</option>)}
                </select>
                <label style={lbl}>Quantity Out</label>
                <input type="number" min="1" className="field-input" value={formOut.quantityOut} onChange={e => setFormOut({ ...formOut, quantityOut: e.target.value })} required placeholder="e.g. 20" />
                <label style={lbl}>Date</label>
                <input type="date" className="field-input" value={formOut.stockOutDate} onChange={e => setFormOut({ ...formOut, stockOutDate: e.target.value })} required />
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
                  <button type="submit" className={`form-btn ${editOutId ? 'form-btn-update' : 'form-btn-save'}`}>
                    {editOutId ? '💾 Update' : '✅ Save'}
                  </button>
                  {editOutId && <button type="button" className="form-btn form-btn-cancel" onClick={() => { setEditOutId(null); setFormOut(emptyOut); }}>✖ Cancel</button>}
                </div>
              </form>
            </div>

            <div className="rainbow-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3 className="section-title" style={{ marginBottom: 0 }}>📋 Stock Out Records</h3>
                <input className="field-input no-print" placeholder="🔍 Search item..." style={{ margin: 0, width: '200px' }} value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={tbl}>
                  <thead>
                    <tr style={{ background: 'linear-gradient(135deg,#f97316,#ef4444)', color: '#fff' }}>
                      {['#', 'Item Name', 'Qty Out', 'Total Qty Out', 'Date', 'Recorded By', 'Actions'].map(h => (
                        <th key={h} style={th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {stockOut.length === 0 && <tr><td colSpan="7" style={empty}>No records found</td></tr>}
                    {stockOut.map((r, i) => (
                      <tr key={r.StockOutID} className="table-row" style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={td}>{i + 1}</td>
                        <td style={{ ...td, fontWeight: 600 }}>{r.ItemName}</td>
                        <td style={{ ...td, color: '#f97316', fontWeight: 700 }}>{r.QuantityOut}</td>
                        <td style={{ ...td, color: '#ef4444', fontWeight: 700 }}>{r.TotalQuantityOut}</td>
                        <td style={td}>{r.StockOutDate?.slice(0, 10)}</td>
                        <td style={td}>{r.User_Name}</td>
                        <td style={td} className="no-print">
                          <button className="action-btn btn-edit" onClick={() => { setEditOutId(r.StockOutID); setFormOut({ itemName: r.ItemName, quantityOut: r.QuantityOut, stockOutDate: r.StockOutDate?.slice(0, 10) }); }}>✏️ Edit</button>
                          <button className="action-btn btn-delete" onClick={() => deleteStockOut(r.StockOutID)}>🗑️ Del</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── STOCK REPORT ───────────────────────────────────────────────── */}
        {tab === 'report' && (
          <div className="rainbow-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h3 className="section-title" style={{ marginBottom: 0 }}>📊 Daily Stock Status Report</h3>
              <span style={{ fontSize: '0.85rem', color: '#666', background: '#f0f4f8', padding: '0.4rem 0.8rem', borderRadius: '20px', border: '1px solid #e2e8f0' }}>
                📅 {new Date().toLocaleDateString('en-RW', { dateStyle: 'full' })}
              </span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={tbl}>
                <thead>
                  <tr style={{ background: 'linear-gradient(135deg,#10b981,#059669)', color: '#fff' }}>
                    {['#', 'Item Name', '📥 Total Qty Received', '📤 Total Qty Issued', '📦 Remaining Qty'].map(h => (
                      <th key={h} style={th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.length === 0 && <tr><td colSpan="5" style={empty}>No data available</td></tr>}
                  {report.map((r, i) => (
                    <tr key={i} className="table-row" style={{ borderBottom: '1px solid #e2e8f0', background: i % 2 === 0 ? '#f0fff4' : '#fffbf0' }}>
                      <td style={td}>{i + 1}</td>
                      <td style={{ ...td, fontWeight: 700, color: '#1e3a5f' }}>{r.ItemName}</td>
                      <td style={{ ...td, color: '#10b981', fontWeight: 700 }}>{r.TotalQuantityIn}</td>
                      <td style={{ ...td, color: '#f97316', fontWeight: 700 }}>{r.TotalQuantityOut}</td>
                      <td style={{ ...td, fontWeight: 800, fontSize: '1rem',
                        color: r.RemainingQuantity > 50 ? '#10b981' : r.RemainingQuantity > 10 ? '#f59e0b' : '#ef4444' }}>
                        {r.RemainingQuantity}
                        {r.RemainingQuantity <= 10 && r.RemainingQuantity >= 0 ? ' ⚠️' : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {report.length > 0 && (
              <div style={{ marginTop: '1rem', padding: '0.75rem 1rem', background: 'linear-gradient(135deg,#f0fff4,#fffbf0)', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.82rem', color: '#555', display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                <span>🟢 <strong style={{ color: '#10b981' }}>Green</strong> = Sufficient stock (&gt;50)</span>
                <span>🟡 <strong style={{ color: '#f59e0b' }}>Yellow</strong> = Low stock (11–50)</span>
                <span>🔴 <strong style={{ color: '#ef4444' }}>Red ⚠️</strong> = Critical stock (≤10)</span>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

// Shared micro-styles
const lbl  = { display: 'block', fontWeight: 700, fontSize: '0.8rem', color: '#555', marginBottom: '0.2rem', textTransform: 'uppercase', letterSpacing: '0.5px' };
const tbl  = { width: '100%', borderCollapse: 'collapse', fontSize: '0.87rem' };
const th   = { padding: '0.75rem 0.9rem', textAlign: 'left', fontWeight: 700, whiteSpace: 'nowrap' };
const td   = { padding: '0.6rem 0.9rem' };
const empty = { textAlign: 'center', padding: '2rem', color: '#aaa', fontStyle: 'italic' };
const alertStyle = (bg, color) => ({ background: bg, color, padding: '0.6rem 0.8rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.85rem', textAlign: 'center', fontWeight: 600 });
