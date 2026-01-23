# Reject Unconfirmed Orders Feature

## Overview

A simple flag to automatically reject any orders that are not auto-confirmed. This prevents orders requiring manual attention (payment pending, partial orders) from entering your system.

## How It Works

When `REJECT_UNCONFIRMED_ORDERS=true`:
- ✅ Auto-confirmed orders (COD) → **ACCEPTED**
- ❌ Payment pending orders → **REJECTED**
- ❌ Partial orders → **REJECTED**

## Configuration

### Enable the Flag

**Option 1: Environment Variable**
```bash
REJECT_UNCONFIRMED_ORDERS=true node server/index.js
```

**Option 2: .env File**
```bash
# Create .env file
cp .env.example .env

# Edit .env and set:
REJECT_UNCONFIRMED_ORDERS=true
```

**Option 3: Start Script**
```bash
# Edit start-server.sh
REJECT_UNCONFIRMED_ORDERS=true npm start
```

### Default Behavior

By default, the flag is **OFF** (`false`):
- All orders are accepted and displayed
- Orders requiring attention show warning badges
- Staff manually confirms orders

## Use Cases

### When to Enable

✅ **Enable when:**
- You only want fully automated orders
- You don't want to deal with payment verification
- You want to ignore partial/incomplete orders
- You're testing auto-confirmation only

### When to Keep Disabled

❌ **Keep disabled when:**
- You want to manually review all orders
- You accept online payments that need verification
- You handle partial orders from customers
- You want full visibility of all incoming orders

## What Happens When Rejected

### Server Response
```json
{
  "success": false,
  "error": "Only confirmed orders are accepted. This order requires manual confirmation.",
  "reason": "unconfirmed_order"
}
```

### Server Logs
```
🚫 Rejecting unconfirmed order (payment_status: pending_online, is_partial: false)
```

### VAPI/Caller Experience
- Order is not saved to database
- Order does not appear on dashboard
- VAPI receives 400 error response
- Caller may need to be notified

## Auto-Confirmation Criteria

Orders are auto-confirmed when **ALL** of these are true:
1. Payment method is COD
2. Not a partial order

## Examples

### Scenario 1: COD Order
```javascript
{
  payment_status: 'cod',
  is_partial: false
}
```
**Result**: ✅ Auto-confirmed → ACCEPTED (even with flag ON)

### Scenario 2: Payment Pending Order
```javascript
{
  payment_status: 'pending_online',
  is_partial: false
}
```
**Result**: 
- Flag OFF → ⚠️ Accepted, needs attention
- Flag ON → ❌ REJECTED

### Scenario 3: Partial Order
```javascript
{
  payment_status: 'cod',
  is_partial: true
}
```
**Result**:
- Flag OFF → ⚠️ Accepted, needs attention
- Flag ON → ❌ REJECTED

## Server Startup

When the flag is enabled, you'll see:
```
🚀 BitBento Restaurant Order System
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📡 Server running on: http://localhost:3000
🌐 Dashboard: http://localhost:3000
📞 VAPI Webhook: http://localhost:3000/api/orders
⚠️  REJECT_UNCONFIRMED_ORDERS: ENABLED - Only auto-confirmed orders accepted
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

## Testing

### Test with Flag OFF (Default)
```bash
# All orders accepted
node test-unified.js
```

### Test with Flag ON
```bash
# Only auto-confirmed orders accepted
REJECT_UNCONFIRMED_ORDERS=true node test-unified.js
```

Expected results with flag ON:
- ✅ Standard orders (COD) → Created
- ❌ Attention orders (payment pending) → Rejected
- ❌ Partial orders → Rejected

## Monitoring

### Check Flag Status
```bash
curl http://localhost:3000/api/config
```

Response:
```json
{
  "success": true,
  "data": {
    "showAttentionOrders": false,
    "port": 3000
  }
}
```

### Watch Logs
```bash
# See rejected orders in real-time
tail -f logs/app.log | grep "Rejecting unconfirmed"
```

## Recommendations

### For Production
- **Keep flag OFF** if you want full order visibility
- Enable only if you're 100% confident in auto-confirmation
- Monitor rejection rates before enabling permanently

### For Testing
- **Enable flag** to test auto-confirmation only
- Helps identify orders that need attention

## Troubleshooting

### Orders Not Appearing
**Problem**: Orders aren't showing up on dashboard

**Solution**: Check if flag is enabled
```bash
# Check environment
echo $REJECT_UNCONFIRMED_ORDERS

# Check server logs for rejection messages
grep "Rejecting unconfirmed" logs/app.log
```

### All Orders Rejected
**Problem**: Even good orders are being rejected

**Possible causes**:
1. Payment method not COD
2. Orders marked as partial

**Solution**: Review VAPI configuration and order data

## Related Features

- **Auto-Confirmation**: Orders with COD payment
- **Attention Badges**: Visual indicators for orders needing review
- **Thermal Printing**: Auto-prints confirmed orders

## Summary

Simple, powerful flag to control order acceptance:
- **ON**: Only auto-confirmed orders accepted
- **OFF**: All orders accepted (default)

Perfect for when you want a fully automated, hands-off order system! 🚀
