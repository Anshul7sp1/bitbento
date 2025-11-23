# 🚀 BitBento Deployment Guide

This guide will help you deploy BitBento in your restaurant.

## 📋 What You Need

- 1 Windows machine to run the server (can be any existing computer)
- 2+ Windows machines for terminals (existing computers)
- All machines on the same local network (WiFi/Ethernet)
- Internet connection (for VAPI integration)

## 🔧 Step-by-Step Setup

### Step 1: Prepare the Server Machine

1. **Install Node.js**
   - Download from: https://nodejs.org/
   - Choose LTS version (recommended)
   - Run installer and follow prompts
   - Verify installation: Open Command Prompt and type `node --version`

2. **Copy BitBento Files**
   - Copy the entire `bitbento` folder to the server machine
   - Recommended location: `C:\bitbento`

3. **Install Dependencies**
   - Open Command Prompt
   - Navigate to folder: `cd C:\bitbento`
   - Run: `npm install`
   - Wait for installation to complete

4. **Find Server IP Address**
   - Open Command Prompt
   - Run: `ipconfig`
   - Look for "IPv4 Address" (e.g., 192.168.1.100)
   - Write this down - you'll need it!

5. **Start the Server**
   - In Command Prompt: `npm start`
   - You should see:
     ```
     🚀 BitBento Restaurant Order System
     📡 Server running on: http://localhost:3000
     ```
   - Keep this window open!

### Step 2: Configure Windows Firewall

1. Open Windows Defender Firewall
2. Click "Advanced settings"
3. Click "Inbound Rules" → "New Rule"
4. Select "Port" → Next
5. Select "TCP" and enter port: `3000`
6. Allow the connection
7. Apply to all profiles (Domain, Private, Public)
8. Name it: "BitBento Server"

### Step 3: Setup Terminals

On each terminal machine:

1. **Open Web Browser**
   - Use Chrome, Edge, or Firefox
   - Navigate to: `http://[SERVER_IP]:3000`
   - Replace `[SERVER_IP]` with the IP from Step 1.4
   - Example: `http://192.168.1.100:3000`

2. **Verify Connection**
   - You should see "BitBento Order Dashboard"
   - Connection status should show "Connected" (green dot)
   - If not connected, check firewall and network

3. **Optional: Fullscreen Mode**
   - Press F11 for fullscreen
   - Press F11 again to exit

4. **Optional: Auto-Start on Boot**
   - Create a shortcut to Chrome with URL
   - Place in Windows Startup folder:
     - Press `Win + R`
     - Type: `shell:startup`
     - Paste shortcut there

### Step 4: Configure VAPI

1. **For Local Testing (Using ngrok)**
   - Download ngrok: https://ngrok.com/download
   - Extract and run: `ngrok http 3000`
   - Copy the HTTPS URL (e.g., `https://abc123.ngrok.io`)
   - In VAPI dashboard, set webhook to: `https://abc123.ngrok.io/api/orders`

2. **For Production (Port Forwarding)**
   - Access your router settings (usually 192.168.1.1)
   - Find "Port Forwarding" or "Virtual Server"
   - Add new rule:
     - External Port: 80 or 443
     - Internal Port: 3000
     - Internal IP: [Your Server IP]
     - Protocol: TCP
   - Get your public IP: https://whatismyipaddress.com/
   - In VAPI, set webhook to: `http://[YOUR_PUBLIC_IP]/api/orders`

3. **Test VAPI Integration**
   - Make a test call to your VAPI number
   - Place an order
   - Order should appear on all terminals within seconds

### Step 5: Run Server Automatically

**Option A: Using PM2 (Recommended)**

```bash
# Install PM2 globally
npm install -g pm2

# Start BitBento with PM2
cd C:\bitbento
pm2 start server/index.js --name bitbento

# Make it start on boot
pm2 startup
pm2 save
```

**Option B: Windows Task Scheduler**

1. Open Task Scheduler
2. Create Basic Task
3. Name: "BitBento Server"
4. Trigger: "When the computer starts"
5. Action: "Start a program"
6. Program: `C:\Program Files\nodejs\node.exe`
7. Arguments: `C:\bitbento\server\index.js`
8. Start in: `C:\bitbento`

## 🧪 Testing

### Test 1: Manual API Call

Open Command Prompt and run:

```bash
curl -X POST http://localhost:3000/api/orders ^
  -H "Content-Type: application/json" ^
  -d "{\"customer_phone\":\"+1234567890\",\"items\":[{\"name\":\"Test Pizza\",\"quantity\":1}]}"
```

### Test 2: Using Test Script

```bash
cd C:\bitbento
node test-order.js
```

This will create 5 sample orders. Check if they appear on all terminals.

## 📊 Daily Operations

### Starting the Day

1. Turn on server machine
2. Server should start automatically (if configured)
3. Open terminals in browser
4. Verify "Connected" status

### During Service

1. New orders appear automatically
2. Waiters click "Acknowledge" when they see order
3. Click "Start Preparing" when passing to kitchen
4. Click "Complete" when order is ready
5. Click "Remove" to clear completed orders

### End of Day

1. All orders should be marked "Completed"
2. Server keeps running (no need to stop)
3. Database automatically saves all data

## 🔧 Maintenance

### Viewing Logs

Server logs appear in the Command Prompt window. To save logs:

```bash
npm start > logs.txt 2>&1
```

### Database Backup

The database is stored in: `C:\bitbento\data\orders.db`

To backup:
1. Stop the server
2. Copy `orders.db` to backup location
3. Restart server

### Clearing Old Orders

Orders are never automatically deleted. To clear:

1. Stop the server
2. Delete `C:\bitbento\data\orders.db`
3. Restart server (creates fresh database)

Or use the dashboard to manually remove completed orders.

## 🐛 Troubleshooting

### Problem: Terminals show "Disconnected"

**Solutions:**
- Check if server is running
- Verify firewall allows port 3000
- Ensure all devices on same network
- Try restarting server

### Problem: Orders not appearing

**Solutions:**
- Check VAPI webhook URL is correct
- Test with manual API call
- Check server logs for errors
- Verify internet connection

### Problem: Server crashes

**Solutions:**
- Check server logs for error message
- Restart server: `npm start`
- If persists, delete database and restart
- Check disk space

### Problem: Slow performance

**Solutions:**
- Clear old orders from database
- Restart server
- Check network speed
- Close unnecessary programs

## 📞 Quick Reference

### Important URLs

- **Dashboard:** `http://[SERVER_IP]:3000`
- **Health Check:** `http://[SERVER_IP]:3000/api/health`
- **VAPI Webhook:** `http://[SERVER_IP]:3000/api/orders`

### Important Commands

```bash
# Start server
npm start

# Test orders
node test-order.js

# Check if server is running
curl http://localhost:3000/api/health

# View all orders
curl http://localhost:3000/api/orders
```

### Important Files

- **Database:** `data/orders.db`
- **Server:** `server/index.js`
- **Dashboard:** `public/index.html`
- **Logs:** Check Command Prompt window

## 🔒 Security Checklist

- [ ] Firewall configured to allow only port 3000
- [ ] Router port forwarding uses non-standard external port
- [ ] VAPI webhook uses HTTPS (if using ngrok)
- [ ] Regular database backups scheduled
- [ ] Server machine has antivirus installed
- [ ] Windows updates enabled
- [ ] Strong WiFi password set

## 📈 Scaling

### Adding More Terminals

Simply open the dashboard URL on any new machine. No configuration needed!

### Multiple Locations

Each location needs its own server. Orders are not shared between locations.

### Higher Order Volume

The system can handle 100+ orders per hour easily. If you need more:
- Use a dedicated server machine
- Upgrade to PostgreSQL database
- Consider cloud hosting

## 💡 Tips

1. **Keep server machine always on** - Use a dedicated PC or laptop
2. **Use wired connection for server** - More stable than WiFi
3. **Train staff on status workflow** - Pending → Acknowledged → Preparing → Completed
4. **Clear completed orders daily** - Keeps dashboard clean
5. **Test VAPI integration regularly** - Ensure webhook is working
6. **Monitor server logs** - Catch issues early

---

**Need Help?** Check the main README.md or server logs for more information.
