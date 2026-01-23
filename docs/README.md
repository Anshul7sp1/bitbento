# 🍱 BitBento - Voice AI Restaurant Order Management System

A real-time voice AI-powered restaurant order management system that integrates with VAPI to automate order taking and display orders across multiple terminals.

## 🌟 Features

- ✅ **Real-time Order Sync** - All terminals update instantly via WebSocket
- 📞 **VAPI Integration** - Receives orders from voice AI calls
- 🖥️ **Multi-Terminal Support** - Display orders on unlimited terminals
- 📊 **Order Status Tracking** - Pending → Acknowledged → Preparing → Completed
- 🎨 **Beautiful UI** - Modern, responsive dashboard with color-coded statuses
- 🔔 **Audio Notifications** - Alerts when new orders arrive
- 💾 **SQLite Database** - Lightweight, file-based storage (no DB server needed)
- 🌐 **Zero Cloud Costs** - Runs entirely on local network
- 📝 **Comprehensive Logging** - Automatic logging for debugging and monitoring

## 🏗️ Architecture

```
┌─────────────┐
│   VAPI      │ (Voice AI)
└──────┬──────┘
       │ POST /api/orders
       ▼
┌─────────────────────┐
│  Node.js Server     │
│  - Express API      │
│  - Socket.IO        │
│  - SQLite DB        │
└──────┬──────────────┘
       │ WebSocket
       ├──────────┬──────────┐
       ▼          ▼          ▼
   Terminal 1  Terminal 2  Terminal N
```

## 📋 Prerequisites

- **Node.js** (v14 or higher) - [Download here](https://nodejs.org/)
- **Windows 10** machines for terminals
- **Internet connection** for VAPI webhook (use ngrok for testing)

## 🚀 Quick Start

### Windows Users:

Double-click `start-server.bat` - that's it!

### Mac/Linux Users:

```bash
./start-server.sh
```

### Manual Start:

```bash
# 1. Install dependencies
npm install

# 2. Start the server
npm start
```

The server will start on `http://localhost:3000`

## 🖥️ Terminal Setup

### On Each Windows Terminal:

1. Open Chrome/Edge browser
2. Navigate to: `http://[SERVER_IP]:3000`
   - Replace `[SERVER_IP]` with the IP address of the machine running the server
   - Example: `http://192.168.1.100:3000`
3. Press **F11** for fullscreen mode (optional)
4. The dashboard will automatically connect and sync

### Finding Your Server IP:

On the server machine, run:
```bash
# Windows
ipconfig

# Look for "IPv4 Address" under your active network adapter
```

## 📞 VAPI Integration

### 1. Configure VAPI Webhook

In your VAPI dashboard, set the webhook URL to:
```
http://[YOUR_SERVER_IP]:3000/api/orders
```

### 2. For Testing (Using Built-in Ngrok)

BitBento has **ngrok integration built-in**! Just enable it in your `.env` file:

```bash
# 1. Get your free ngrok authtoken from: https://dashboard.ngrok.com/get-started/your-authtoken
# 2. Add to .env:
ENABLE_NGROK=true
NGROK_AUTHTOKEN=your_token_here

# 3. Start server
npm start
```

The server will automatically:
- Start an ngrok tunnel
- Display the public URL in the console
- Show you the exact webhook URL for VAPI

**See [docs/NGROK-SETUP.md](docs/NGROK-SETUP.md) for detailed setup instructions.**

### 3. VAPI Webhook Payload Format

VAPI should send a POST request with this JSON format:

```json
{
  "customer_phone": "+1234567890",
  "items": [
    {
      "name": "Margherita Pizza",
      "quantity": 2
    },
    {
      "name": "Caesar Salad",
      "quantity": 1
    }
  ],
  "special_instructions": "Extra cheese, no onions"
}
```

## 🔌 API Endpoints

### For VAPI:
- `POST /api/orders` - Create new order

### For Terminals (used internally):
- `GET /api/orders` - Get all orders
- `GET /api/orders/:id` - Get specific order
- `PUT /api/orders/:id` - Update order status
- `DELETE /api/orders/:id` - Delete order

### Health Check:
- `GET /api/health` - Check if server is running

## 📊 Order Status Flow

```
Pending → Acknowledged → Preparing → Completed
   ↓
Cancelled (at any stage)
```

## 🎨 Dashboard Features

### Filter Tabs
- **All Orders** - View all orders
- **Pending** - New orders waiting for acknowledgment
- **Acknowledged** - Orders confirmed by staff
- **Preparing** - Orders being prepared
- **Completed** - Finished orders

### Order Actions
- **Acknowledge** - Confirm order received
- **Start Preparing** - Mark order as in preparation
- **Complete** - Mark order as done
- **Cancel** - Cancel the order
- **Remove** - Delete completed/cancelled orders

## 🛠️ Development

### Run in Development Mode (with auto-restart):

```bash
npm run dev
```

### Project Structure

```
bitbento/
├── server/
│   ├── index.js          # Main server file
│   └── database.js       # Database operations
├── public/
│   ├── index.html        # Dashboard HTML
│   ├── styles.css        # Dashboard styles
│   └── app.js            # Dashboard JavaScript
├── data/
│   └── orders.db         # SQLite database (auto-created)
├── package.json
└── README.md
```

## 🔒 Security Notes

For production deployment:
1. Add authentication for terminals
2. Secure VAPI webhook with API key
3. Use HTTPS (SSL certificate)
4. Set up firewall rules
5. Regular database backups

## 🐛 Troubleshooting

### Terminals Not Connecting?
- Check if server is running: `http://localhost:3000/api/health`
- Verify firewall allows port 3000
- Ensure all devices are on same network
- Check server IP address is correct

### Orders Not Appearing?
- Check browser console for errors (F12)
- Verify VAPI webhook URL is correct
- Test with manual API call:
  ```bash
  curl -X POST http://localhost:3000/api/orders \
    -H "Content-Type: application/json" \
    -d '{
      "customer_phone": "+1234567890",
      "items": [{"name": "Test Item", "quantity": 1}]
    }'
  ```

### Database Issues?
- Delete `data/orders.db` and restart server (will create fresh DB)

## 📝 Testing

### Using Test Script (Recommended):

```bash
node test-order.js
```

This creates 5 sample orders automatically.

### Create Test Order (Manual):

```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customer_phone": "+1234567890",
    "items": [
      {"name": "Margherita Pizza", "quantity": 2},
      {"name": "Caesar Salad", "quantity": 1}
    ],
    "special_instructions": "Extra cheese"
  }'
```

## 🚀 Production Deployment

### Option 1: Run as Windows Service

Use [node-windows](https://github.com/coreybutler/node-windows) to run as a service:

```bash
npm install -g node-windows
```

### Option 2: Use PM2

```bash
npm install -g pm2
pm2 start server/index.js --name bitbento
pm2 startup
pm2 save
```

### Option 3: Port Forwarding

Configure your router to forward external port to server:
- External: 80 or 443
- Internal: 3000
- Protocol: TCP

## 📞 Support

For issues or questions:
1. Check the troubleshooting section
2. Review server logs in terminal
3. Check browser console (F12) on terminals

## 📚 Documentation

- **[DEPLOYMENT.md](DEPLOYMENT.md)** - Complete deployment guide for production
- **[API.md](API.md)** - Full API reference and examples
- **[TROUBLESHOOTING.md](TROUBLESHOOTING.md)** - Common issues and solutions

## 🎯 Dashboard

- **Order Dashboard:** `http://localhost:3000`

## 📄 License

ISC License - Free to use and modify

---

**Built with ❤️ for restaurants to streamline their ordering process**
