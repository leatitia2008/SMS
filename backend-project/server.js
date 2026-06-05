import express from 'express';
import mysql from 'mysql2/promise';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import session from 'express-session';

const app = express();
const port = 5000;

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(session({
  secret: 'sms_secret_key',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

const db = await mysql.createConnection({
  host: 'localhost', user: 'root', password: '', database: 'SMS'
});

// Auto-create tables
await db.execute(`CREATE TABLE IF NOT EXISTS Users (
  UserID INT AUTO_INCREMENT PRIMARY KEY,
  User_Name VARCHAR(100) NOT NULL UNIQUE,
  Password VARCHAR(255) NOT NULL
)`);
await db.execute(`CREATE TABLE IF NOT EXISTS StockIn (
  StockInID INT AUTO_INCREMENT PRIMARY KEY,
  ItemName VARCHAR(100) NOT NULL,
  Description VARCHAR(255),
  QuantityIn INT NOT NULL,
  TotalQuantityIn INT NOT NULL,
  SupplierName VARCHAR(100) NOT NULL,
  StockInDate DATE NOT NULL,
  UserID INT,
  FOREIGN KEY (UserID) REFERENCES Users(UserID)
)`);
await db.execute(`CREATE TABLE IF NOT EXISTS StockOut (
  StockOutID INT AUTO_INCREMENT PRIMARY KEY,
  ItemName VARCHAR(100) NOT NULL,
  QuantityOut INT NOT NULL,
  TotalQuantityOut INT NOT NULL,
  StockOutDate DATE NOT NULL,
  UserID INT,
  FOREIGN KEY (UserID) REFERENCES Users(UserID)
)`);

// Auth middleware
const requireAuth = (req, res, next) => {
  if (!req.session.user) return res.status(401).json({ message: 'Unauthorized' });
  next();
};

// AUTH
app.post('/api/register', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ message: 'All fields required' });
  const hashed = await bcrypt.hash(password, 10);
  try {
    const [result] = await db.execute('INSERT INTO Users (User_Name, Password) VALUES (?, ?)', [username, hashed]);
    res.json({ success: true, userId: result.insertId });
  } catch {
    res.status(409).json({ message: 'Username already exists' });
  }
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  const [users] = await db.execute('SELECT * FROM Users WHERE User_Name = ?', [username]);
  if (!users.length || !(await bcrypt.compare(password, users[0].Password)))
    return res.status(401).json({ message: 'Invalid credentials' });
  req.session.user = { id: users[0].UserID, username: users[0].User_Name };
  res.json({ success: true, user: req.session.user });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

app.get('/api/session', (req, res) => {
  if (req.session.user) res.json({ user: req.session.user });
  else res.status(401).json({ message: 'Not logged in' });
});

// STOCKIN CRUD
app.get('/api/stockin', requireAuth, async (req, res) => {
  const { search } = req.query;
  let query = 'SELECT s.*, u.User_Name FROM StockIn s LEFT JOIN Users u ON s.UserID = u.UserID';
  const params = [];
  if (search) { query += ' WHERE s.ItemName LIKE ? OR s.SupplierName LIKE ?'; params.push(`%${search}%`, `%${search}%`); }
  query += ' ORDER BY s.StockInDate DESC';
  const [rows] = await db.execute(query, params);
  res.json(rows);
});

app.post('/api/stockin', requireAuth, async (req, res) => {
  const { itemName, description, quantityIn, supplierName, stockInDate } = req.body;
  const [prev] = await db.execute('SELECT COALESCE(SUM(QuantityIn),0) as total FROM StockIn WHERE ItemName = ?', [itemName]);
  const totalQuantityIn = prev[0].total + parseInt(quantityIn);
  await db.execute(
    'INSERT INTO StockIn (ItemName, Description, QuantityIn, TotalQuantityIn, SupplierName, StockInDate, UserID) VALUES (?,?,?,?,?,?,?)',
    [itemName, description, quantityIn, totalQuantityIn, supplierName, stockInDate, req.session.user.id]
  );
  res.json({ success: true });
});

app.put('/api/stockin/:id', requireAuth, async (req, res) => {
  const { itemName, description, quantityIn, supplierName, stockInDate } = req.body;
  const [prev] = await db.execute('SELECT COALESCE(SUM(QuantityIn),0) as total FROM StockIn WHERE ItemName = ? AND StockInID != ?', [itemName, req.params.id]);
  const totalQuantityIn = prev[0].total + parseInt(quantityIn);
  await db.execute(
    'UPDATE StockIn SET ItemName=?, Description=?, QuantityIn=?, TotalQuantityIn=?, SupplierName=?, StockInDate=? WHERE StockInID=?',
    [itemName, description, quantityIn, totalQuantityIn, supplierName, stockInDate, req.params.id]
  );
  res.json({ success: true });
});

app.delete('/api/stockin/:id', requireAuth, async (req, res) => {
  await db.execute('DELETE FROM StockIn WHERE StockInID = ?', [req.params.id]);
  res.json({ success: true });
});

// STOCKOUT CRUD
app.get('/api/stockout', requireAuth, async (req, res) => {
  const { search } = req.query;
  let query = 'SELECT s.*, u.User_Name FROM StockOut s LEFT JOIN Users u ON s.UserID = u.UserID';
  const params = [];
  if (search) { query += ' WHERE s.ItemName LIKE ?'; params.push(`%${search}%`); }
  query += ' ORDER BY s.StockOutDate DESC';
  const [rows] = await db.execute(query, params);
  res.json(rows);
});

app.post('/api/stockout', requireAuth, async (req, res) => {
  const { itemName, quantityOut, stockOutDate } = req.body;
  const [prev] = await db.execute('SELECT COALESCE(SUM(QuantityOut),0) as total FROM StockOut WHERE ItemName = ?', [itemName]);
  const totalQuantityOut = prev[0].total + parseInt(quantityOut);
  await db.execute(
    'INSERT INTO StockOut (ItemName, QuantityOut, TotalQuantityOut, StockOutDate, UserID) VALUES (?,?,?,?,?)',
    [itemName, quantityOut, totalQuantityOut, stockOutDate, req.session.user.id]
  );
  res.json({ success: true });
});

app.put('/api/stockout/:id', requireAuth, async (req, res) => {
  const { itemName, quantityOut, stockOutDate } = req.body;
  const [prev] = await db.execute('SELECT COALESCE(SUM(QuantityOut),0) as total FROM StockOut WHERE ItemName = ? AND StockOutID != ?', [itemName, req.params.id]);
  const totalQuantityOut = prev[0].total + parseInt(quantityOut);
  await db.execute(
    'UPDATE StockOut SET ItemName=?, QuantityOut=?, TotalQuantityOut=?, StockOutDate=? WHERE StockOutID=?',
    [itemName, quantityOut, totalQuantityOut, stockOutDate, req.params.id]
  );
  res.json({ success: true });
});

app.delete('/api/stockout/:id', requireAuth, async (req, res) => {
  await db.execute('DELETE FROM StockOut WHERE StockOutID = ?', [req.params.id]);
  res.json({ success: true });
});

// DAILY STOCK STATUS REPORT
app.get('/api/reports/stock', requireAuth, async (req, res) => {
  const query = `
    SELECT 
      items.ItemName,
      COALESCE(si.TotalIn, 0) AS TotalQuantityIn,
      COALESCE(so.TotalOut, 0) AS TotalQuantityOut,
      COALESCE(si.TotalIn, 0) - COALESCE(so.TotalOut, 0) AS RemainingQuantity
    FROM (
      SELECT ItemName FROM StockIn
      UNION
      SELECT ItemName FROM StockOut
    ) items
    LEFT JOIN (SELECT ItemName, SUM(QuantityIn) as TotalIn FROM StockIn GROUP BY ItemName) si ON items.ItemName = si.ItemName
    LEFT JOIN (SELECT ItemName, SUM(QuantityOut) as TotalOut FROM StockOut GROUP BY ItemName) so ON items.ItemName = so.ItemName
    ORDER BY items.ItemName
  `;
  const [rows] = await db.execute(query);
  res.json(rows);
});

app.listen(port, () => console.log(`SMS Server running on port ${port}`));
