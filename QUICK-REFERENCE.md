# 📋 BitBento Quick Reference Card

Print this page and keep it near your terminals!

---

## 🚀 Starting the Server

### Windows
```
Double-click: start-server.bat
```

### Mac/Linux
```bash
./start-server.sh
```

### Manual
```bash
npm start
```

---

## 🌐 Important URLs

| Purpose | URL |
|---------|-----|
| **Order Dashboard** | `http://[SERVER_IP]:3000` |
| **Admin Analytics** | `http://[SERVER_IP]:3000/admin` |
| **Health Check** | `http://[SERVER_IP]:3000/api/health` |
| **VAPI Webhook** | `http://[SERVER_IP]:3000/api/orders` |

Replace `[SERVER_IP]` with your server's IP address (e.g., 192.168.1.100)

---

## 📊 Order Status Flow

```
Pending → Acknowledged → Preparing → Completed
   ↓
Cancelled (at any stage)
```

### Status Colors
- 🔴 **Pending** - Red (urgent, needs attention)
- 🟠 **Acknowledged** - Orange (confirmed)
- 🔵 **Preparing** - Blue (in progress)
- 🟢 **Completed** - Green (done)
- ⚫ **Cancelled** - Gray (cancelled)

---

## 🎯 Terminal Actions

| Button | Action | Next Status |
|--------|--------|-------------|
| **✓ Acknowledge** | Confirm order received | Acknowledged |
| **🍳 Start Preparing** | Begin preparation | Preparing |
| **✓ Complete** | Order finished | Completed |
| **✕ Cancel** | Cancel order | Cancelled |
| **🗑️ Remove** | Delete from list | Deleted |

---

## 🔍 Filter Tabs

- **All Orders** - Show everything
- **Pending** - New orders only
- **Acknowledged** - Confirmed orders
- **Preparing** - Orders in progress
- **Completed** - Finished orders

---

## 🆘 Quick Troubleshooting

### Terminal Shows "Disconnected"

1. Check if server is running
2. Verify URL: `http://[SERVER_IP]:3000`
3. Check WiFi connection
4. Refresh page (Ctrl+F5)

### Orders Not Appearing

1. Check connection status (green dot)
2. Refresh page (Ctrl+F5)
3. Clear browser cache
4. Check server is running

### Can't Update Order Status

1. Check connection (green dot)
2. Refresh page
3. Try different browser
4. Check server logs

### Server Won't Start

1. Check if port 3000 is free
2. Run: `npm install`
3. Check Node.js is installed
4. See TROUBLESHOOTING.md

---

## 🔧 Useful Commands

### Check Server Status
```bash
curl http://localhost:3000/api/health
```

### Create Test Order
```bash
node test-order.js
```

### Find Server IP (Windows)
```bash
ipconfig
```

### Find Server IP (Mac/Linux)
```bash
ifconfig
```

### View Logs
```bash
# Windows
type logs\bitbento-[DATE].log

# Mac/Linux
cat logs/bitbento-[DATE].log
```

### Restart Server
```
1. Press Ctrl+C in server window
2. Run: npm start
```

---

## 📞 VAPI Configuration

### Webhook URL Format
```
http://[YOUR_PUBLIC_IP]:3000/api/orders
```

### Required Payload
```json
{
  "items": [
    {"name": "Item Name", "quantity": 1}
  ]
}
```

### Optional Fields
```json
{
  "customer_phone": "+1234567890",
  "special_instructions": "Extra cheese"
}
```

---

## 🎨 Keyboard Shortcuts

| Key | Action |
|-----|--------|
| **F11** | Fullscreen mode |
| **F5** | Refresh page |
| **Ctrl+F5** | Hard refresh (clear cache) |
| **F12** | Open developer tools |
| **Ctrl+Shift+Delete** | Clear browser data |

---

## 📱 Browser Recommendations

✅ **Chrome** (Recommended)  
✅ **Microsoft Edge**  
✅ **Firefox**  
❌ Internet Explorer (Not supported)

---

## 🔐 Security Checklist

- [ ] Server on private network
- [ ] Firewall allows port 3000
- [ ] Strong WiFi password
- [ ] Regular database backups
- [ ] Server machine secure

---

## 📊 Daily Checklist

### Morning
- [ ] Turn on server machine
- [ ] Verify server is running
- [ ] Check all terminals connected
- [ ] Test with sample order

### During Service
- [ ] Monitor connection status
- [ ] Acknowledge orders promptly
- [ ] Update status as needed
- [ ] Clear completed orders

### End of Day
- [ ] Mark all orders complete
- [ ] Check admin analytics
- [ ] Note any issues
- [ ] Server can stay running

---

## 📞 Emergency Contacts

| Issue | Action |
|-------|--------|
| **Server crashed** | Restart: `npm start` |
| **Terminal disconnected** | Refresh browser |
| **Database error** | See TROUBLESHOOTING.md |
| **Network issue** | Check WiFi/router |

---

## 📚 Documentation Files

| File | Purpose |
|------|---------|
| **README.md** | Project overview |
| **DEPLOYMENT.md** | Production setup |
| **API.md** | API reference |
| **TROUBLESHOOTING.md** | Problem solving |
| **FEATURES.md** | Feature list |
| **QUICK-REFERENCE.md** | This file |

---

## 💡 Pro Tips

1. **Keep server machine always on** for 24/7 operation
2. **Use wired connection** for server (more stable)
3. **Bookmark dashboard URL** on all terminals
4. **Enable fullscreen mode** (F11) for cleaner look
5. **Clear completed orders** regularly to keep dashboard clean
6. **Check analytics daily** to track performance
7. **Backup database weekly** for safety
8. **Test VAPI integration** before service hours

---

## 🎯 Common Scenarios

### New Order Arrives
1. Hear notification sound
2. See order appear (red badge)
3. Click "✓ Acknowledge"
4. Pass to kitchen

### Order Being Prepared
1. Click "🍳 Start Preparing"
2. Status changes to blue
3. Kitchen prepares food

### Order Ready
1. Click "✓ Complete"
2. Status changes to green
3. Deliver to customer

### Cancel Order
1. Click "✕ Cancel"
2. Confirm cancellation
3. Order marked cancelled

### Clear Old Orders
1. Go to "Completed" tab
2. Click "🗑️ Remove" on old orders
3. Or delete from database

---

## 📈 Performance Targets

| Metric | Target |
|--------|--------|
| **Order acknowledgment** | < 30 seconds |
| **Preparation time** | 10-20 minutes |
| **Total processing** | < 25 minutes |
| **Order accuracy** | > 95% |
| **System uptime** | > 99% |

---

## 🔢 Quick Stats (Admin Dashboard)

- **Total Orders Today** - All orders received
- **Completed** - Successfully delivered
- **Active Orders** - Currently in progress
- **Avg Processing Time** - Minutes from order to complete
- **Popular Items** - Top 10 most ordered
- **Hourly Chart** - Orders by hour

---

## 🎨 Visual Guide

### Order Card Layout
```
┌─────────────────────────────┐
│ ORD-XXX-XXX    [Pending]    │ ← Header
├─────────────────────────────┤
│ 🕒 5m ago                    │
│ 📞 +1234567890              │ ← Meta info
├─────────────────────────────┤
│ Items:                       │
│ • Pizza x2                   │
│ • Salad x1                   │ ← Items
├─────────────────────────────┤
│ ⚠️ Extra cheese             │ ← Special notes
├─────────────────────────────┤
│ [Acknowledge] [Cancel]       │ ← Actions
└─────────────────────────────┘
```

---

## 🔄 System Architecture

```
VAPI → Server → Database
         ↓
    WebSocket
         ↓
   Terminals (1, 2, 3...)
```

---

## 📱 Terminal Setup Steps

1. Open Chrome browser
2. Go to: `http://[SERVER_IP]:3000`
3. Verify "Connected" status
4. Press F11 for fullscreen
5. Ready to receive orders!

---

## ⚡ Speed Tips

- Use **Tab** key to navigate buttons
- **Double-click** order card to expand (future)
- Use **filter tabs** to focus on relevant orders
- Keep **completed orders** cleared
- **Refresh** page if it feels slow

---

**Print this page and keep it handy! 📄**

For detailed help, see the full documentation files.
