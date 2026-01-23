require('dotenv').config();

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const ngrok = require('@ngrok/ngrok');
const { dbOperations } = require('./database');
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
const REJECT_UNCONFIRMED_ORDERS = process.env.REJECT_UNCONFIRMED_ORDERS === 'true';
const ENABLE_AUDIO_NOTIFICATIONS = process.env.ENABLE_AUDIO_NOTIFICATIONS !== 'false';
const ENABLE_NGROK = process.env.ENABLE_NGROK === 'true';
const NGROK_AUTHTOKEN = process.env.NGROK_AUTHTOKEN;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/resources', express.static(path.join(__dirname, '..', 'resources')));

const generateOrderNumber = (orderType = 'delivery', customerPhone = null) => {
  const prefix = orderType === 'takeaway' ? 'TKW' : 'DLY';
  const now = new Date();
  let hours = now.getHours();
  const minutes = now.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  const timeStr = `${hours.toString().padStart(2, '0')}${minutes.toString().padStart(2, '0')}${ampm}`;
  
  let phoneSuffix = '0000';
  if (customerPhone) {
    const digits = customerPhone.replace(/\D/g, '');
    if (digits.length >= 4) phoneSuffix = digits.slice(-4);
  }
  
  return `${prefix}-${timeStr}-${phoneSuffix}`;
};

const convertOrderToPrintFormat = (order) => {
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-AU', { day: '2-digit', month: '2-digit', year: '2-digit' });
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  
  const subtotal = order.items.reduce((sum, item) => sum + (item.price || 0) * (item.quantity || 1), 0);
  const gst = subtotal * 0.1;
  
  return {
    restaurantName: "PRESTO PASTA & PIZZA",
    address: "4 MOOKARI ST, COBARM",
    phone: "PH: 03 58 722 019",
    abn: "ABN: 49685857005",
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
    subtotal,
    gst,
    total: subtotal,
    tendered: subtotal,
    change: 0,
    paymentMethod: order.payment_status === 'cod' ? 'CASH' : 'ONLINE',
    isPaid: ['online', 'cod'].includes(order.payment_status),
    footerMessage: "ENJOY YOUR MEAL!"
  };
};

const printOrder = async (order) => {
  try {
    console.log(`🖨️ Printing order ${order.order_number} to all printers...`);
    const result = await printOrderReceipt(convertOrderToPrintFormat(order));
    
    if (result.success) {
      console.log(`✅ Order ${order.order_number} printed to ${result.printedTo.length} printer(s)`);
    } else {
      console.log(`⚠️ Failed to print order ${order.order_number}:`, result.errors);
    }
    return result;
  } catch (error) {
    console.error(`❌ Error printing order ${order.order_number}:`, error);
    return { success: false, error: error.message };
  }
};

io.on('connection', (socket) => {
  logger.info('Terminal connected', { socketId: socket.id });
  socket.on('disconnect', () => {
    logger.info('Terminal disconnected', { socketId: socket.id });
  });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

app.get('/api/config', (req, res) => {
  res.json({ 
    success: true, 
    data: {
      enableAudioNotifications: ENABLE_AUDIO_NOTIFICATIONS,
      rejectUnconfirmedOrders: REJECT_UNCONFIRMED_ORDERS,
      port: PORT
    }
  });
});

app.get('/api/orders', (req, res) => {
  try {
    const { created, status } = req.query;
    
    const orders = status ? dbOperations.getOrdersByStatus(status)
      : created === 'today' ? dbOperations.getTodaysOrders()
      : dbOperations.getAllOrders();
    
    res.json({ success: true, data: orders });
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/orders/:id', (req, res) => {
  try {
    const order = dbOperations.getOrderById(req.params.id);
    if (!order) return res.status(404).json({ success: false, error: 'Order not found' });
    
    res.json({ success: true, data: order });
  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/orders', (req, res) => {
  try {
    const {
      customer_name,
      phone,
      address,
      order_type,
      items,
      payment_method,
      total_amount,
      special_instructions,
      is_partial
    } = req.body;
    
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Items array is required and must not be empty' 
      });
    }
    
    const paymentMethodMap = { cash: 'cod', card: 'online' };
    const payment_status = paymentMethodMap[payment_method] || payment_method || 'cod';
    const orderType = order_type || 'delivery';
    
    const { street = null, suburb = null, postcode = null, unit = null, delivery_notes = null } = address || {};
    
    const isPartial = is_partial !== undefined && is_partial !== null
      ? (typeof is_partial === 'string' ? ['true', '1'].includes(is_partial.toLowerCase())
        : typeof is_partial === 'number' ? is_partial === 1
        : Boolean(is_partial))
      : false;
    
    const initialStatus = payment_status === 'cod' && !isPartial ? 'confirmed' : 'pending';
    
    if (REJECT_UNCONFIRMED_ORDERS && initialStatus !== 'confirmed') {
      console.log(`🚫 Rejecting unconfirmed order (payment_status: ${payment_status}, is_partial: ${isPartial})`);
      return res.status(400).json({ 
        success: false, 
        error: 'Only confirmed orders are accepted. This order requires manual confirmation.',
        reason: 'unconfirmed_order'
      });
    }
    
    const orderData = {
      order_number: generateOrderNumber(orderType, phone),
      customer_name,
      customer_phone: phone,
      orderType,
      street,
      suburb,
      postcode,
      unit,
      delivery_notes,
      payment_status,
      is_partial: isPartial,
      total_amount: total_amount || 0,
      items,
      special_instructions,
      status: initialStatus,
    };
    
    console.log('📥 Received order data:', { 
      customer_name, 
      phone, 
      payment_status, 
      is_partial: isPartial, 
      orderType, 
      total_amount,
      status: initialStatus 
    });
    
    const newOrder = dbOperations.createOrder(orderData);
    io.emit('order:created', newOrder);
    
    console.log('📦 New order created:', newOrder.order_number);
    
    if (newOrder.status === 'confirmed') {
      printOrder(newOrder).catch(err => console.error('Print error (non-blocking):', err));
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

app.put('/api/orders/:id', (req, res) => {
  try {
    const { status } = req.body;
    
    if (!status) {
      return res.status(400).json({ success: false, error: 'Status is required' });
    }
    
    const validStatuses = ['pending', 'confirmed', 'fulfilled', 'posted_on_pos', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ 
        success: false, 
        error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` 
      });
    }
    
    const updatedOrder = dbOperations.updateOrderStatus(req.params.id, status);
    if (!updatedOrder) return res.status(404).json({ success: false, error: 'Order not found' });
    
    io.emit('order:updated', updatedOrder);
    console.log('✏️ Order updated:', updatedOrder.order_number, '→', status);
    
    if (status === 'confirmed') {
      printOrder(updatedOrder).catch(err => console.error('Print error (non-blocking):', err));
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

app.put('/api/orders/:id/payment', (req, res) => {
  try {
    const { payment_status } = req.body;
    
    if (!payment_status) {
      return res.status(400).json({ success: false, error: 'Payment status is required' });
    }
    
    const updatedOrder = dbOperations.updatePaymentStatus(req.params.id, payment_status);
    if (!updatedOrder) return res.status(404).json({ success: false, error: 'Order not found' });
    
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

app.delete('/api/orders/:id', (req, res) => {
  try {
    const deleted = dbOperations.deleteOrder(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, error: 'Order not found' });
    
    io.emit('order:deleted', { id: req.params.id });
    
    console.log('🗑️ Order deleted:', req.params.id);
    
    res.json({ success: true, message: 'Order deleted successfully' });
  } catch (error) {
    console.error('Error deleting order:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

const startServer = async () => {
  server.listen(PORT, async () => {
    console.log('🚀 BitBento Restaurant Order System');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📡 Server running on: http://localhost:${PORT}`);
    console.log(`🌐 Dashboard: http://localhost:${PORT}`);
    
    if (ENABLE_NGROK) {
      try {
        console.log('🔄 Starting ngrok tunnel...');
        
        const ngrokOptions = { addr: PORT };
        
        if (NGROK_AUTHTOKEN) {
          ngrokOptions.authtoken = NGROK_AUTHTOKEN;
        } else {
          console.log('⚠️  Running without authtoken (limited to 2 hours)');
          console.log('   💡 Get free token: https://dashboard.ngrok.com/get-started/your-authtoken');
        }
        
        const listener = await ngrok.forward(ngrokOptions);
        const ngrokUrl = listener.url();
        console.log('✅ Ngrok tunnel established!');
        console.log(`🌍 Public URL: ${ngrokUrl}`);
        console.log(`📞 VAPI Webhook: ${ngrokUrl}/api/orders`);
        console.log('   Use this URL in your VAPI dashboard');
        
        if (!NGROK_AUTHTOKEN) {
          console.log('   ⏰ Note: Tunnel will expire in 2 hours (no authtoken)');
        }
      } catch (error) {
        console.error('❌ Failed to start ngrok:', error.message);
        console.log('   Server will continue running on local network only');
      }
    } else {
      console.log(`📞 VAPI Webhook (Local): http://localhost:${PORT}/api/orders`);
      console.log('   💡 Tip: Set ENABLE_NGROK=true in .env for public access');
    }
    
    if (REJECT_UNCONFIRMED_ORDERS) {
      console.log('⚠️  REJECT_UNCONFIRMED_ORDERS: ENABLED - Only confirmed orders accepted');
    }
    if (!ENABLE_AUDIO_NOTIFICATIONS) {
      console.log('🔇 AUDIO_NOTIFICATIONS: DISABLED - All terminals will be silent');
    }
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  });
};

startServer().catch(error => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

module.exports = { app, server, io };
