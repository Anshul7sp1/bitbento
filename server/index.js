const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const { dbOperations } = require('./database');
const analytics = require('./analytics');
const logger = require('./logger');
const { printOrderReceipt } = require('./printOrderReceipt');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/resources', express.static(path.join(__dirname, '..', 'resources')));

// Generate unique order number
const generateOrderNumber = (orderType = 'delivery', customerPhone = null) => {
  // Determine prefix based on order type
  const prefix = orderType === 'takeaway' ? 'TKW' : 'DLY';
  
  // Get current time in 12-hour format with AM/PM
  const now = new Date();
  let hours = now.getHours();
  const minutes = now.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12; // Convert 0 to 12
  const timeStr = `${hours.toString().padStart(2, '0')}${minutes.toString().padStart(2, '0')}${ampm}`;
  
  // Get last 4 digits of phone number or use 0000
  let phoneSuffix = '0000';
  if (customerPhone) {
    // Extract only digits from phone number
    const digits = customerPhone.replace(/\D/g, '');
    if (digits.length >= 4) {
      phoneSuffix = digits.slice(-4);
    }
  }
  
  return `${prefix}-${timeStr}-${phoneSuffix}`;
};

// Convert order data to printer format
const convertOrderToPrintFormat = (order) => {
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-AU', { day: '2-digit', month: '2-digit', year: '2-digit' });
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  
  // Calculate totals
  const subtotal = order.items.reduce((sum, item) => sum + (item.price || 0) * (item.quantity || 1), 0);
  const gst = subtotal * 0.1; // 10% GST
  const total = subtotal;
  
  return {
    restaurantName: "BITBENTO",
    address: "Your Restaurant Address",
    phone: "PH: Your Phone Number",
    abn: "ABN: Your ABN",
    orderType: order.orderType === 'delivery' ? 'DELIVERY' : order.orderType === 'takeaway' ? 'PICK UP' : 'SHOP',
    date: dateStr,
    time: timeStr,
    orderNumber: order.order_number,
    takenBy: "SYSTEM",
    estimatedTime: "",
    isAsap: true,
    customerName: order.customer_name || "",
    customerPhone: order.customer_phone || "",
    customerAddress: order.address || "",
    customerSuburb: "",
    items: order.items.map(item => ({
      name: item.name,
      price: item.price || 0,
      quantity: item.quantity || 1,
      modifiers: item.modifiers || []
    })),
    subtotal: subtotal,
    gst: gst,
    total: total,
    tendered: total,
    change: 0,
    paymentMethod: order.payment_status === 'cod' ? 'CASH' : 'ONLINE',
    isPaid: order.payment_status === 'online' || order.payment_status === 'cod',
    footerMessage: "ENJOY YOUR MEAL!"
  };
};

// Print order receipt to all printers
const printOrder = async (order) => {
  try {
    console.log(`🖨️  Printing order ${order.order_number} to all printers...`);
    const printData = convertOrderToPrintFormat(order);
    const result = await printOrderReceipt(printData);
    
    if (result.success) {
      console.log(`✅ Order ${order.order_number} printed to ${result.printedTo.length} printer(s)`);
    } else {
      console.log(`⚠️  Failed to print order ${order.order_number}:`, result.errors);
    }
    
    return result;
  } catch (error) {
    console.error(`❌ Error printing order ${order.order_number}:`, error);
    return { success: false, error: error.message };
  }
};

// Socket.IO connection handling
io.on('connection', (socket) => {
  logger.info('Terminal connected', { socketId: socket.id });
  
  socket.on('disconnect', () => {
    logger.info('Terminal disconnected', { socketId: socket.id });
  });
});

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Get all orders
app.get('/api/orders', (req, res) => {
  try {
    const orders = dbOperations.getAllOrders();
    res.json({ success: true, data: orders });
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get today's orders only
app.get('/api/orders/today', (req, res) => {
  try {
    const orders = dbOperations.getTodaysOrders();
    res.json({ success: true, data: orders });
  } catch (error) {
    console.error('Error fetching today\'s orders:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get single order
app.get('/api/orders/:id', (req, res) => {
  try {
    const order = dbOperations.getOrderById(req.params.id);
    
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }
    
    res.json({ success: true, data: order });
  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create new order (VAPI webhook endpoint)
app.post('/api/orders', (req, res) => {
  try {
    const { customer_phone, items, special_instructions, orderType, address, payment_status, is_partial, confidence_score } = req.body;
    
    // Validate required fields
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Items array is required and must not be empty' 
      });
    }
    
    // Determine initial status based on confidence score and payment method
    let initialStatus = 'pending';
    if (confidence_score && confidence_score > 0.95 && payment_status === 'cod') {
      initialStatus = 'confirmed';
      console.log('✨ High confidence COD order - auto-confirming (confidence: ' + confidence_score + ')');
    }
    
    // Create order data
    const orderData = {
      order_number: generateOrderNumber(orderType, customer_phone),
      customer_phone,
      orderType,
      address,
      payment_status,
      is_partial,
      items,
      special_instructions,
      status: initialStatus,
      confidence_score
    };
    
    console.log('📥 Received order data:', { payment_status, is_partial, orderType, confidence_score, status: initialStatus });
    
    // Save to database
    const newOrder = dbOperations.createOrder(orderData);
    
    // Broadcast to all connected terminals
    io.emit('order:created', newOrder);
    
    console.log('📦 New order created:', newOrder.order_number);
    
    // Print receipt if order is confirmed
    if (newOrder.status === 'confirmed') {
      printOrder(newOrder).catch(err => {
        console.error('Print error (non-blocking):', err);
      });
    }
    
    res.status(201).json({ 
      success: true, 
      data: newOrder,
      message: 'Order created successfully' 
    });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update order status
app.put('/api/orders/:id', (req, res) => {
  try {
    const { status } = req.body;
    
    if (!status) {
      return res.status(400).json({ 
        success: false, 
        error: 'Status is required' 
      });
    }
    
    // Validate status
    const validStatuses = ['pending', 'confirmed', 'fulfilled', 'posted_on_pos', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ 
        success: false, 
        error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` 
      });
    }
    
    const updatedOrder = dbOperations.updateOrderStatus(req.params.id, status);
    
    if (!updatedOrder) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }
    
    // Broadcast update to all terminals
    io.emit('order:updated', updatedOrder);
    
    console.log('✏️ Order updated:', updatedOrder.order_number, '→', status);
    
    // Print receipt if order status changed to confirmed
    if (status === 'confirmed') {
      printOrder(updatedOrder).catch(err => {
        console.error('Print error (non-blocking):', err);
      });
    }
    
    res.json({ 
      success: true, 
      data: updatedOrder,
      message: 'Order updated successfully' 
    });
  } catch (error) {
    console.error('Error updating order:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update payment status
app.put('/api/orders/:id/payment', (req, res) => {
  try {
    const { payment_status } = req.body;
    
    if (!payment_status) {
      return res.status(400).json({ 
        success: false, 
        error: 'Payment status is required' 
      });
    }
    
    const updatedOrder = dbOperations.updatePaymentStatus(req.params.id, payment_status);
    
    if (!updatedOrder) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }
    
    // Broadcast update to all terminals
    io.emit('order:updated', updatedOrder);
    
    console.log('💳 Payment status updated:', updatedOrder.order_number, '→', payment_status);
    
    res.json({ 
      success: true, 
      data: updatedOrder,
      message: 'Payment status updated successfully' 
    });
  } catch (error) {
    console.error('Error updating payment status:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete order
app.delete('/api/orders/:id', (req, res) => {
  try {
    const deleted = dbOperations.deleteOrder(req.params.id);
    
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }
    
    // Broadcast deletion to all terminals
    io.emit('order:deleted', { id: req.params.id });
    
    console.log('🗑️ Order deleted:', req.params.id);
    
    res.json({ 
      success: true, 
      message: 'Order deleted successfully' 
    });
  } catch (error) {
    console.error('Error deleting order:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get orders by status
app.get('/api/orders/status/:status', (req, res) => {
  try {
    const orders = dbOperations.getOrdersByStatus(req.params.status);
    res.json({ success: true, data: orders });
  } catch (error) {
    logger.error('Error fetching orders by status', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

// Analytics endpoints
app.get('/api/analytics/stats', (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const stats = analytics.getOrderStats(startDate, endDate);
    res.json({ success: true, data: stats });
  } catch (error) {
    logger.error('Error fetching analytics stats', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/analytics/popular-items', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const items = analytics.getPopularItems(limit);
    res.json({ success: true, data: items });
  } catch (error) {
    logger.error('Error fetching popular items', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/analytics/summary', (req, res) => {
  try {
    const summary = analytics.getDailySummary();
    res.json({ success: true, data: summary });
  } catch (error) {
    logger.error('Error fetching daily summary', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/analytics/hourly', (req, res) => {
  try {
    const distribution = analytics.getHourlyDistribution();
    res.json({ success: true, data: distribution });
  } catch (error) {
    logger.error('Error fetching hourly distribution', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

// Serve dashboard
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// Serve admin dashboard
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'admin.html'));
});

// Start server
server.listen(PORT, () => {
  console.log('🚀 BitBento Restaurant Order System');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`📡 Server running on: http://localhost:${PORT}`);
  console.log(`🌐 Dashboard: http://localhost:${PORT}`);
  console.log(`📞 VAPI Webhook: http://localhost:${PORT}/api/orders`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
});

module.exports = { app, server, io };
