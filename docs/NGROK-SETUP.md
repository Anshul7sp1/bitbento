# 🌍 Ngrok Integration Setup

## What is Ngrok?

Ngrok creates a secure tunnel from the public internet to your local server. This allows VAPI to send webhooks to your local development server without needing to deploy to a cloud server.

## Quick Start (No Account Needed!)

**Want to try ngrok immediately without signing up?**

1. Open your `.env` file
2. Set: `ENABLE_NGROK=true`
3. Leave `NGROK_AUTHTOKEN` empty or commented out
4. Run: `npm start`

**Limitations:**
- ⏰ Tunnel expires after 2 hours
- ⚠️ Lower rate limits
- 🔄 Random URL each time

**For longer sessions, get a free authtoken (takes 2 minutes):**

## Full Setup with Authtoken (Recommended)

### Step 1: Create Ngrok Account

1. Go to https://ngrok.com
2. Sign up for a **free account** (no credit card required)
3. Verify your email

### Step 2: Get Your Authtoken

1. Log in to ngrok dashboard
2. Go to: https://dashboard.ngrok.com/get-started/your-authtoken
3. Copy your authtoken (looks like: `2abc...xyz123`)

### Step 3: Configure BitBento

1. Open your `.env` file
2. Add these lines:
   ```bash
   ENABLE_NGROK=true
   NGROK_AUTHTOKEN=paste_your_token_here
   ```

### Step 4: Start Server

```bash
npm start
```

You'll see output like:
```
🚀 BitBento Restaurant Order System
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📡 Server running on: http://localhost:3000
🌐 Dashboard: http://localhost:3000
🔄 Starting ngrok tunnel...
✅ Ngrok tunnel established!
🌍 Public URL: https://abc123.ngrok.io
📞 VAPI Webhook: https://abc123.ngrok.io/api/orders
   Use this URL in your VAPI dashboard
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

### Step 5: Configure VAPI

1. Copy the **VAPI Webhook URL** from the console
2. Go to your VAPI dashboard
3. Paste the URL in the webhook configuration
4. Save!

## Usage Modes

### Local Network Mode (Restaurant)
```bash
# .env
ENABLE_NGROK=false
```
- Use for production in restaurant
- Terminals connect via local IP
- No internet dependency
- Free forever

### Ngrok Mode (Testing with VAPI)
```bash
# .env
ENABLE_NGROK=true
NGROK_AUTHTOKEN=your_token_here
```
- Use for development/testing
- VAPI can reach your local server
- Public URL changes each restart (free plan)
- Perfect for testing voice AI integration

## Free Plan Limitations

- ✅ Unlimited tunnels
- ✅ HTTPS support
- ⚠️ URL changes on each restart
- ⚠️ 40 connections/minute limit (plenty for testing)

## Paid Plan Benefits ($8/month)

- ✅ Static domain (URL never changes)
- ✅ Custom domain support
- ✅ Higher rate limits
- ✅ More simultaneous tunnels

## Troubleshooting

### "NGROK_AUTHTOKEN not found"
**Solution:** Add your authtoken to `.env` file

### "Failed to start ngrok"
**Possible causes:**
1. Invalid authtoken
2. Network firewall blocking ngrok
3. Another ngrok instance running

**Solution:** 
- Check authtoken is correct
- Restart your computer
- Kill other ngrok processes

### URL changes every restart
**Solution:** Upgrade to ngrok paid plan for static domain

## Security Notes

1. **Never commit `.env` file** - It contains your authtoken
2. **Authtoken is like a password** - Keep it secret
3. **Free plan URLs are public** - Anyone with the URL can access
4. **Use local mode in production** - Ngrok is for testing only

## Best Practices

### Development Workflow

```bash
# 1. Testing with VAPI (use ngrok)
ENABLE_NGROK=true npm start

# 2. Testing locally (no ngrok)
ENABLE_NGROK=false npm start

# 3. Production in restaurant (no ngrok)
ENABLE_NGROK=false npm start
```

### When to Use Ngrok

✅ **Use ngrok when:**
- Testing VAPI integration
- Demonstrating to clients remotely
- Debugging webhook issues
- Developing voice AI features

❌ **Don't use ngrok for:**
- Production deployment in restaurant
- Long-term hosting
- High-traffic scenarios
- When local network is sufficient

## Alternative: Deploy to Cloud

If you need a permanent public URL, consider:
- **Heroku** (free tier available)
- **Railway** (free tier available)
- **Render** (free tier available)
- **DigitalOcean** ($5/month)

See `DEPLOYMENT.md` for cloud deployment guides.

---

**Questions?** Check the main README or create an issue on GitHub.
