

CREATE DATABASE IF NOT EXISTS SMS;
USE SMS;

-- ------------------------------------------------------------
-- Table: Users
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS Users (
  UserID   INT AUTO_INCREMENT PRIMARY KEY,
  User_Name VARCHAR(100) NOT NULL UNIQUE,
  Password  VARCHAR(255) NOT NULL
);

-- ------------------------------------------------------------
-- Table: StockIn
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS StockIn (
  StockInID      INT AUTO_INCREMENT PRIMARY KEY,
  ItemName       VARCHAR(100) NOT NULL,
  Description    VARCHAR(255),
  QuantityIn     INT NOT NULL,
  TotalQuantityIn INT NOT NULL,
  SupplierName   VARCHAR(100) NOT NULL,
  StockInDate    DATE NOT NULL,
  UserID         INT,
  FOREIGN KEY (UserID) REFERENCES Users(UserID)
);

-- ------------------------------------------------------------
-- Table: StockOut
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS StockOut (
  StockOutID      INT AUTO_INCREMENT PRIMARY KEY,
  ItemName        VARCHAR(100) NOT NULL,
  QuantityOut     INT NOT NULL,
  TotalQuantityOut INT NOT NULL,
  StockOutDate    DATE NOT NULL,
  UserID          INT,
  FOREIGN KEY (UserID) REFERENCES Users(UserID)
);

-- ------------------------------------------------------------
-- Sample User (password: admin123  — bcrypt hashed)
-- To use plain passwords, register via the app instead.
-- ------------------------------------------------------------
INSERT INTO Users (User_Name, Password) VALUES
('admin', '$2a$10$Xk1zB7Kq2QwL9mVpN3oRuOeY5F8dCjT0HsGiAb4W6nPeMlZvKyrDu');

-- ------------------------------------------------------------
-- Sample StockIn Records
-- ------------------------------------------------------------
INSERT INTO StockIn (ItemName, Description, QuantityIn, TotalQuantityIn, SupplierName, StockInDate, UserID) VALUES
('Steel bars',     '12mm diameter steel bars',       100, 100, 'Kigali Steel Ltd',    '2025-07-01', 1),
('Cement',         'Portland cement 50kg bags',       200, 200, 'CIMERWA',             '2025-07-01', 1),
('Iron sheets',    '0.3mm gauge iron sheets',          50,  50, 'Rwanda Steel',        '2025-07-02', 1),
('Ceramic tiles',  '60x60cm white ceramic tiles',     300, 300, 'Tile House Rwanda',   '2025-07-02', 1),
('Wheelbarrows',   'Heavy duty construction wheelbarrow', 30, 30, 'BuildPro Rwanda',  '2025-07-03', 1),
('Painting brush', 'Assorted sizes painting brushes', 150, 150, 'Paint World Kigali', '2025-07-03', 1),
('Color Paint',    '20L white exterior paint',         80,  80, 'Sadolin Rwanda',     '2025-07-04', 1),
('Masonry nails',  '3 inch masonry nails (1kg packs)', 500, 500, 'Kigali Hardware',   '2025-07-04', 1);

-- ------------------------------------------------------------
-- Sample StockOut Records
-- ------------------------------------------------------------
INSERT INTO StockOut (ItemName, QuantityOut, TotalQuantityOut, StockOutDate, UserID) VALUES
('Steel bars',     20,  20, '2025-07-05', 1),
('Cement',         50,  50, '2025-07-05', 1),
('Iron sheets',    10,  10, '2025-07-06', 1),
('Ceramic tiles',  60,  60, '2025-07-06', 1),
('Wheelbarrows',    5,   5, '2025-07-07', 1),
('Painting brush', 30,  30, '2025-07-07', 1),
('Color Paint',    15,  15, '2025-07-08', 1),
('Masonry nails', 100, 100, '2025-07-08', 1);
