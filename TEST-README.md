# BitBento Test Scripts

This directory contains test scripts for the BitBento order management system.

## Unified Test Script (Recommended)

### `test-unified.js`

**The main test script that consolidates all testing scenarios.**

**Features:**
- ✅ Automatic database cleanup before running tests
- ✅ No duplicate order ID issues
- ✅ Tests all scenarios: standard orders, attention orders, confidence-based auto-confirmation
- ✅ Comprehensive reporting
- ✅ Proper delays between orders to simulate real-world usage

**Usage:**
```bash
node test-unified.js
```

**What it tests:**
1. **Standard Orders** - Regular delivery and takeaway orders
2. **Attention Orders** - Orders requiring special attention (pending payments, partial orders)
3. **Confidence Orders** - Tests auto-confirmation based on confidence scores

**Expected Results:**
- Kanban board shows today's orders
- High confidence COD orders (>0.95) are auto-confirmed
- Attention orders show red pulsing cards and popup windows
- Order IDs in format: `DLY-0205PM-3210` or `TKW-1130AM-8900`

---

## Legacy Test Scripts

These scripts are kept for backward compatibility but **we recommend using `test-unified.js` instead**.

### `test-order.js`
Creates 5 sample orders with various configurations.

**Issues:**
- ❌ No database cleanup
- ❌ May cause duplicate order ID errors on repeated runs

### `test-attention.js`
Tests attention system with 2 orders requiring special handling.

**Issues:**
- ❌ No database cleanup
- ❌ Limited test coverage

### `test-confidence.js`
Tests confidence score auto-confirmation logic.

**Issues:**
- ❌ No database cleanup
- ❌ Requires `node-fetch` dependency

### `test-order-number.js`
Simple test for order number generation format (doesn't create actual orders).

---

## Quick Start

1. **Start the server:**
   ```bash
   node server/index.js
   ```

2. **Run the unified test:**
   ```bash
   node test-unified.js
   ```

3. **View results:**
   Open http://localhost:3000 in your browser

---

## Test Data

The unified test creates orders with Indian phone numbers and addresses for realistic testing:
- Phone format: `+91-98765-XXXXX`
- Cities: Bangalore, Mumbai, Delhi, Chennai, Pune
- Order types: Delivery and Takeaway
- Payment methods: COD and Online

---

## Troubleshooting

**Error: "Cannot connect to server"**
- Make sure the server is running on port 3000
- Run: `node server/index.js`

**Error: "UNIQUE constraint failed"**
- This shouldn't happen with `test-unified.js` as it cleans the database first
- If using legacy scripts, manually delete `data/orders.db` and restart the server

**Popups not appearing:**
- Check if your browser is blocking popups
- Allow popups for localhost:3000

---

## Development

To add new test scenarios, edit `test-unified.js` and add orders to the `testOrders` object:

```javascript
const testOrders = {
  standard: [ /* your orders */ ],
  attention: [ /* your orders */ ],
  confidence: [ /* your orders */ ]
};
```
