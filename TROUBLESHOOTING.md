# 🔧 BitBento Troubleshooting Guide

Common issues and their solutions.

---

## 🚨 Server Issues

### Problem: Server won't start

**Symptoms:**
- Error: "Cannot find module"
- Error: "EADDRINUSE"
- Server crashes immediately

**Solutions:**

1. **Missing dependencies:**
   ```bash
   cd /path/to/bitbento
   npm install
   ```

2. **Port already in use:**
   ```bash
   # Windows - Find and kill process on port 3000
   netstat -ano | findstr :3000
   taskkill /PID [PID_NUMBER] /F
   
   # Mac/Linux
   lsof -ti:3000 | xargs kill -9
   ```

3. **Check Node.js version:**
   ```bash
   node --version
   # Should be v14 or higher
   ```

4. **Try different port:**
   Edit `server/index.js` and change:
   ```javascript
   const PORT = process.env.PORT || 3001; // Changed from 3000
   ```

---

### Problem: Server crashes randomly

**Symptoms:**
- Server stops responding
- Terminal shows error messages
- Orders stop syncing

**Solutions:**

1. **Check logs:**
   ```bash
   # Look in logs/ directory
   cat logs/bitbento-[DATE].log
   ```

2. **Check disk space:**
   ```bash
   # Windows
   dir C:\
   
   # Mac/Linux
   df -h
   ```

3. **Database corruption:**
   ```bash
   # Backup and recreate database
   cd data
   copy orders.db orders.db.backup  # Windows
   cp orders.db orders.db.backup    # Mac/Linux
   del orders.db                     # Windows
   rm orders.db                      # Mac/Linux
   # Restart server - will create fresh DB
   ```

4. **Memory issues:**
   - Close unnecessary programs
   - Restart the server machine
   - Consider upgrading RAM

---

### Problem: High CPU/Memory usage

**Symptoms:**
- Server machine is slow
- High CPU usage in Task Manager
- System freezes

**Solutions:**

1. **Clear old orders:**
   - Use admin dashboard to view order count
   - Delete completed orders regularly
   - Consider archiving old data

2. **Optimize database:**
   ```bash
   # Stop server first
   # Then run SQLite VACUUM command
   sqlite3 data/orders.db "VACUUM;"
   ```

3. **Limit order history:**
   - Implement automatic cleanup of orders older than X days
   - Export old orders before deletion

---

## 🖥️ Terminal Issues

### Problem: Terminal shows "Disconnected"

**Symptoms:**
- Red dot in connection status
- Orders don't appear
- "Disconnected" message

**Solutions:**

1. **Check server is running:**
   - Go to server machine
   - Verify Command Prompt window is open
   - Check for error messages

2. **Verify network connection:**
   ```bash
   # On terminal machine, ping server
   ping [SERVER_IP]
   ```

3. **Check firewall:**
   - Windows Defender Firewall
   - Allow port 3000 for Node.js
   - Check router firewall settings

4. **Verify URL:**
   - Should be: `http://[SERVER_IP]:3000`
   - NOT: `https://` (no SSL)
   - NOT: `localhost` (unless on server machine)

5. **Clear browser cache:**
   - Press Ctrl+Shift+Delete
   - Clear cached images and files
   - Reload page (Ctrl+F5)

---

### Problem: Orders appear but can't update status

**Symptoms:**
- Orders display correctly
- Clicking buttons does nothing
- No error messages

**Solutions:**

1. **Check browser console:**
   - Press F12
   - Look for JavaScript errors
   - Check Network tab for failed requests

2. **Verify API connectivity:**
   ```bash
   # Test from terminal machine
   curl http://[SERVER_IP]:3000/api/health
   ```

3. **Clear browser cache and reload:**
   - Ctrl+Shift+Delete
   - Clear everything
   - Close and reopen browser

4. **Try different browser:**
   - Chrome, Edge, or Firefox
   - Update browser to latest version

---

### Problem: Orders not appearing in real-time

**Symptoms:**
- Orders appear after page refresh
- No audio notification
- Delay in updates

**Solutions:**

1. **Check WebSocket connection:**
   - Open browser console (F12)
   - Look for Socket.IO connection messages
   - Should see "Connected to server"

2. **Firewall blocking WebSocket:**
   - Allow WebSocket connections
   - Check corporate firewall settings
   - Try disabling antivirus temporarily

3. **Network issues:**
   - Check WiFi signal strength
   - Use wired connection if possible
   - Restart router

4. **Browser compatibility:**
   - Update to latest browser version
   - Try different browser
   - Disable browser extensions

---

## 📞 VAPI Integration Issues

### Problem: VAPI webhook not working

**Symptoms:**
- Orders don't appear after calls
- VAPI shows webhook errors
- Manual API calls work

**Solutions:**

1. **Verify webhook URL:**
   - Should be: `http://[PUBLIC_IP]:3000/api/orders`
   - Or: `https://[NGROK_URL]/api/orders`
   - Check for typos

2. **Test webhook manually:**
   ```bash
   curl -X POST http://[YOUR_SERVER]:3000/api/orders \
     -H "Content-Type: application/json" \
     -d '{"items":[{"name":"Test","quantity":1}]}'
   ```

3. **Check VAPI logs:**
   - Login to VAPI dashboard
   - Check webhook delivery logs
   - Look for error messages

4. **Port forwarding issues:**
   - Verify router port forwarding
   - Check external IP hasn't changed
   - Test from external network

5. **Use ngrok for testing:**
   ```bash
   ngrok http 3000
   # Use the HTTPS URL in VAPI
   ```

---

### Problem: Orders missing data

**Symptoms:**
- Orders appear but missing items
- No customer phone
- Incomplete information

**Solutions:**

1. **Check VAPI payload:**
   - Verify VAPI sends correct JSON format
   - Check required fields: `items` array
   - Review VAPI configuration

2. **Check server logs:**
   ```bash
   # Look for validation errors
   cat logs/bitbento-[DATE].log | grep ERROR
   ```

3. **Test with correct format:**
   ```json
   {
     "customer_phone": "+1234567890",
     "items": [
       {"name": "Pizza", "quantity": 2}
     ],
     "special_instructions": "Extra cheese"
   }
   ```

---

## 🗄️ Database Issues

### Problem: Database locked

**Symptoms:**
- Error: "database is locked"
- Orders not saving
- Server crashes

**Solutions:**

1. **Close all connections:**
   - Stop the server
   - Wait 10 seconds
   - Restart server

2. **Check for multiple instances:**
   ```bash
   # Windows
   tasklist | findstr node
   
   # Mac/Linux
   ps aux | grep node
   ```
   Kill extra Node.js processes

3. **Database corruption:**
   ```bash
   # Backup database
   copy data\orders.db data\orders.db.backup
   
   # Check integrity
   sqlite3 data/orders.db "PRAGMA integrity_check;"
   ```

---

### Problem: Lost orders after restart

**Symptoms:**
- Orders disappear after server restart
- Database appears empty
- Fresh start every time

**Solutions:**

1. **Check database location:**
   - Should be in: `data/orders.db`
   - Verify file exists
   - Check file permissions

2. **Database not saving:**
   - Check disk space
   - Verify write permissions
   - Check antivirus isn't blocking

3. **Wrong database path:**
   - Check `server/database.js`
   - Verify path is correct
   - Use absolute path if needed

---

## 🌐 Network Issues

### Problem: Can't access from other machines

**Symptoms:**
- Works on server machine
- Other machines can't connect
- "Connection refused" error

**Solutions:**

1. **Find server IP:**
   ```bash
   # Windows
   ipconfig
   
   # Mac/Linux
   ifconfig
   ```
   Use IPv4 address (e.g., 192.168.1.100)

2. **Check firewall:**
   - Windows Defender Firewall
   - Allow Node.js
   - Allow port 3000
   - Check "Private" and "Public" networks

3. **Test connectivity:**
   ```bash
   # From terminal machine
   ping [SERVER_IP]
   telnet [SERVER_IP] 3000
   ```

4. **Same network:**
   - Verify all machines on same WiFi/LAN
   - Check router settings
   - Disable AP isolation

---

### Problem: Slow performance

**Symptoms:**
- Orders take long to appear
- Dashboard is laggy
- Buttons slow to respond

**Solutions:**

1. **Network speed:**
   - Check WiFi signal strength
   - Use 5GHz WiFi if available
   - Use wired connection for server

2. **Server performance:**
   - Close unnecessary programs
   - Check CPU/RAM usage
   - Restart server

3. **Browser performance:**
   - Close unused tabs
   - Clear browser cache
   - Disable extensions
   - Update browser

4. **Database optimization:**
   - Clear old orders
   - Run VACUUM command
   - Restart server

---

## 🔐 Security Issues

### Problem: Unauthorized access

**Symptoms:**
- Unknown orders appearing
- Suspicious activity
- External access

**Solutions:**

1. **Change WiFi password:**
   - Use strong password
   - WPA2 or WPA3 encryption
   - Hide SSID

2. **Restrict access:**
   - Use firewall rules
   - Whitelist IP addresses
   - Disable port forwarding

3. **Monitor logs:**
   ```bash
   tail -f logs/bitbento-[DATE].log
   ```

4. **Add authentication:**
   - Implement basic auth
   - Use VPN for remote access
   - Enable HTTPS

---

## 📱 Browser Issues

### Problem: Dashboard not loading

**Symptoms:**
- Blank page
- Loading forever
- 404 error

**Solutions:**

1. **Check URL:**
   - Should be: `http://[SERVER_IP]:3000`
   - Include `http://`
   - No trailing slash needed

2. **Clear cache:**
   - Ctrl+Shift+Delete
   - Clear all cached data
   - Hard reload: Ctrl+F5

3. **Check browser console:**
   - Press F12
   - Look for errors
   - Check Network tab

4. **Try different browser:**
   - Chrome (recommended)
   - Edge
   - Firefox

---

### Problem: Audio notifications not working

**Symptoms:**
- No sound when orders arrive
- Silent notifications
- Audio permission denied

**Solutions:**

1. **Check browser permissions:**
   - Click lock icon in address bar
   - Allow sound/notifications
   - Reload page

2. **Check system volume:**
   - Unmute speakers
   - Increase volume
   - Test with other sounds

3. **Browser autoplay policy:**
   - Click anywhere on page first
   - Browsers block autoplay until user interaction

---

## 🆘 Emergency Procedures

### Complete System Reset

If nothing else works:

1. **Backup data:**
   ```bash
   copy data\orders.db backup\orders-[DATE].db
   ```

2. **Stop server**

3. **Delete node_modules:**
   ```bash
   rmdir /s node_modules  # Windows
   rm -rf node_modules    # Mac/Linux
   ```

4. **Reinstall:**
   ```bash
   npm install
   ```

5. **Start fresh database:**
   ```bash
   del data\orders.db     # Windows
   rm data/orders.db      # Mac/Linux
   ```

6. **Restart server:**
   ```bash
   npm start
   ```

---

## 📞 Getting Help

### Information to Collect

When seeking help, provide:

1. **Error messages:**
   - Screenshot of error
   - Full error text
   - Server logs

2. **System information:**
   - OS version
   - Node.js version (`node --version`)
   - Browser version

3. **What you tried:**
   - Steps to reproduce
   - Solutions attempted
   - When it started

### Diagnostic Commands

```bash
# Check Node.js version
node --version

# Check npm version
npm --version

# Check server status
curl http://localhost:3000/api/health

# Check database
sqlite3 data/orders.db "SELECT COUNT(*) FROM orders;"

# View recent logs
tail -20 logs/bitbento-[DATE].log

# Check port usage
netstat -ano | findstr :3000  # Windows
lsof -i :3000                 # Mac/Linux
```

---

## 💡 Prevention Tips

1. **Regular maintenance:**
   - Clear old orders weekly
   - Restart server daily
   - Update Node.js monthly

2. **Monitoring:**
   - Check logs regularly
   - Monitor disk space
   - Watch CPU/RAM usage

3. **Backups:**
   - Backup database daily
   - Keep multiple backups
   - Test restore procedure

4. **Documentation:**
   - Document your setup
   - Note IP addresses
   - Keep passwords secure

5. **Testing:**
   - Test after changes
   - Verify all terminals
   - Check VAPI integration

---

**Last Updated:** 2025-11-22

**Still having issues?** Check the main README.md or review server logs for more details.
