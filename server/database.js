const Database = require('better-sqlite3');
const path = require('path');

// Initialize SQLite database
const dbPath = path.join(__dirname, '..', 'data', 'orders.db');
const db = new Database(dbPath);

// Enable WAL mode for better concurrent access
db.pragma('journal_mode = WAL');

// Create orders table if it doesn't exist
const createOrdersTable = () => {
  const sql = `
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      customer_phone TEXT,
      items TEXT NOT NULL,
      special_instructions TEXT,
      status TEXT DEFAULT 'pending',
      orderType TEXT,
      address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `;
  db.exec(sql);
  console.log('✅ Orders table ready');
};

// Initialize database
createOrdersTable();

// Database operations
const dbOperations = {
  // Create new order
  createOrder: (orderData) => {
    const stmt = db.prepare(`
      INSERT INTO orders (order_number, customer_phone, items, special_instructions, status, orderType, address)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    const info = stmt.run(
      orderData.order_number,
      orderData.customer_phone || null,
      JSON.stringify(orderData.items),
      orderData.special_instructions || null,
      'pending',
      orderData.orderType,
      orderData.address
    );
    
    return dbOperations.getOrderById(info.lastInsertRowid);
  },

  // Get all orders
  getAllOrders: () => {
    const stmt = db.prepare('SELECT * FROM orders ORDER BY created_at DESC');
    const orders = stmt.all();
    
    return orders.map(order => ({
      ...order,
      items: JSON.parse(order.items)
    }));
  },

  // Get order by ID
  getOrderById: (id) => {
    const stmt = db.prepare('SELECT * FROM orders WHERE id = ?');
    const order = stmt.get(id);
    
    if (order) {
      order.items = JSON.parse(order.items);
    }
    
    return order;
  },

  // Update order status
  updateOrderStatus: (id, status) => {
    const stmt = db.prepare(`
      UPDATE orders 
      SET status = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    
    const info = stmt.run(status, id);
    
    if (info.changes === 0) {
      return null;
    }
    
    return dbOperations.getOrderById(id);
  },

  // Update entire order
  updateOrder: (id, orderData) => {
    const stmt = db.prepare(`
      UPDATE orders 
      SET customer_phone = ?, items = ?, special_instructions = ?, status = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    
    const info = stmt.run(
      orderData.customer_phone || null,
      JSON.stringify(orderData.items),
      orderData.special_instructions || null,
      orderData.status,
      id
    );
    
    if (info.changes === 0) {
      return null;
    }
    
    return dbOperations.getOrderById(id);
  },

  // Delete order
  deleteOrder: (id) => {
    const stmt = db.prepare('DELETE FROM orders WHERE id = ?');
    const info = stmt.run(id);
    
    return info.changes > 0;
  },

  // Get orders by status
  getOrdersByStatus: (status) => {
    const stmt = db.prepare('SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC');
    const orders = stmt.all(status);
    
    return orders.map(order => ({
      ...order,
      items: JSON.parse(order.items)
    }));
  }
};

module.exports = { db, dbOperations };
