# Audio Notifications Control

## Overview

Control audio notifications (sounds and bells) across all terminals from a single server configuration flag.

## How It Works

When `ENABLE_AUDIO_NOTIFICATIONS=false`:
- 🔇 All terminals are silent
- ❌ No "double ding" on new orders
- ❌ No reminder bells for pending orders
- ✅ Visual notifications still work (popups, badges)

When `ENABLE_AUDIO_NOTIFICATIONS=true` (default):
- 🔔 Audio notifications enabled
- ✅ "Double ding" plays on new orders
- ✅ Reminder bell every 30 seconds for pending orders
- ✅ Full audio experience

## Configuration

### Enable/Disable Audio

**Option 1: Environment Variable**
```bash
ENABLE_AUDIO_NOTIFICATIONS=false node server/index.js
```

**Option 2: .env File**
```bash
# Edit .env
ENABLE_AUDIO_NOTIFICATIONS=false
```

**Option 3: Start Script**
```bash
# Edit start-server.sh
export ENABLE_AUDIO_NOTIFICATIONS=false
npm start
```

### Default Behavior

By default, audio is **ENABLED** (`true`):
- New order sound plays
- Reminder bells active
- Full audio experience

## Use Cases

### When to Disable

🔇 **Disable audio when:**
- Working in quiet environments (office, library)
- Multiple terminals in same room (avoid echo)
- Testing without distraction
- Late night operations
- Audio is annoying or disruptive

### When to Keep Enabled

🔔 **Keep enabled when:**
- Kitchen/restaurant environment
- Need audio alerts for new orders
- Terminals are in different rooms
- Staff needs audio cues
- Normal restaurant operations

## Audio Types

### New Order Sound
- **File**: `/resources/double_ding.mp3`
- **Trigger**: When new order arrives
- **Volume**: 70%
- **Duration**: ~1 second

### Reminder Bell
- **File**: `/resources/indicator_bell.mp3`
- **Trigger**: Every 30 seconds if pending orders exist
- **Volume**: 50%
- **Duration**: ~0.5 seconds

## Server Startup

When audio is disabled, you'll see:
```
🚀 BitBento Restaurant Order System
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📡 Server running on: http://localhost:3000
🌐 Dashboard: http://localhost:3000
📞 VAPI Webhook: http://localhost:3000/api/orders
🔇 AUDIO_NOTIFICATIONS: DISABLED - All terminals will be silent
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

## Frontend Behavior

### Browser Console

**Audio Enabled:**
```
🔊 Audio notifications: ENABLED (server config)
🔔 Audio notifications and reminders enabled
```

**Audio Disabled:**
```
🔊 Audio notifications: DISABLED (server config)
🔇 Audio notifications disabled by server
```

### What Still Works

Even with audio disabled:
- ✅ Visual popups for attention orders
- ✅ Order badges and indicators
- ✅ Real-time order updates
- ✅ All dashboard functionality
- ✅ Order status changes

### What Doesn't Work

With audio disabled:
- ❌ New order "double ding" sound
- ❌ Pending order reminder bells
- ❌ Any audio playback

## API Endpoint

Check current audio configuration:
```bash
curl http://localhost:3000/api/config
```

Response:
```json
{
  "success": true,
  "data": {
    "enableAudioNotifications": false,
    "rejectUnconfirmedOrders": true,
    "port": 3000
  }
}
```

## Multi-Terminal Control

**Centralized Control:**
- ✅ One flag controls ALL terminals
- ✅ No need to configure each terminal
- ✅ Consistent experience across all devices
- ✅ Change once, applies everywhere

**How it works:**
1. Server reads `ENABLE_AUDIO_NOTIFICATIONS` from .env
2. Exposes config via `/api/config` endpoint
3. Each terminal fetches config on load
4. Terminals respect server configuration

## Testing

### Test with Audio ON
```bash
# Default - audio enabled
npm start
```

### Test with Audio OFF
```bash
# Disable audio
ENABLE_AUDIO_NOTIFICATIONS=false npm start
```

### Toggle Audio
```bash
# 1. Stop server
pkill -f "node server/index.js"

# 2. Edit .env
# Change ENABLE_AUDIO_NOTIFICATIONS=true to false (or vice versa)

# 3. Restart server
npm start

# 4. Refresh all terminal browsers
```

## Troubleshooting

### Audio Still Playing
**Problem**: Audio plays even though flag is false

**Solutions**:
1. Verify .env file has `ENABLE_AUDIO_NOTIFICATIONS=false`
2. Restart server after changing .env
3. Hard refresh browser (Ctrl+Shift+R or Cmd+Shift+R)
4. Check browser console for config logs

### Audio Not Playing
**Problem**: Audio doesn't play even though flag is true

**Solutions**:
1. Check browser audio permissions
2. Verify audio files exist in `/resources/`
3. Check browser console for errors
4. Try clicking page first (browser autoplay policy)

### Inconsistent Behavior
**Problem**: Some terminals have audio, others don't

**Solutions**:
1. Refresh all terminal browsers
2. Check all terminals are connected to same server
3. Verify server config endpoint returns same value
4. Clear browser cache

## Best Practices

### Production Environment
- **Keep enabled** for kitchen/restaurant terminals
- **Disable** for office/management terminals
- Use separate server instances if needed

### Development
- **Disable** during active development
- **Enable** when testing full workflow
- Use force flag for quick testing

### Multiple Locations
- Each location can have own server with own config
- Or use single server with audio enabled
- Individual terminals can mute browser audio if needed

## Browser Audio Controls

Terminals can also control audio locally:
- Browser tab mute (right-click tab)
- System volume control
- Browser audio settings

**Note**: Server flag is recommended for consistent control.

## Related Features

- **Visual Popups**: Still work when audio disabled
- **Attention Badges**: Still show when audio disabled
- **Order Notifications**: Visual notifications always active

## Quick Reference

```bash
# Enable audio (default)
ENABLE_AUDIO_NOTIFICATIONS=true

# Disable audio
ENABLE_AUDIO_NOTIFICATIONS=false

# Check config
curl http://localhost:3000/api/config

# Restart server
pkill -f "node server/index.js" && npm start
```

## Summary

Simple flag to control audio across all terminals:
- **ON**: Full audio experience (default)
- **OFF**: Silent mode, visual only

Perfect for controlling noise levels in your restaurant! 🔊🔇
