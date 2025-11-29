# BitBento - Confidence Score Feature

## Overview
VAPI sends a confidence score (0-1) with each order indicating how confident the AI is about the order details. This score is used to automatically confirm high-confidence COD orders.

---

## Database Storage

### Schema Addition
```sql
ALTER TABLE orders ADD COLUMN confidence_score REAL;
```

- **Column**: `confidence_score`
- **Type**: `REAL` (floating point number)
- **Nullable**: Yes (NULL for orders without confidence scores)
- **Range**: 0.0 to 1.0

### Example Values
- `0.98` - Very high confidence
- `0.85` - Medium confidence
- `0.65` - Low confidence
- `NULL` - No confidence score provided

---

## Auto-Confirmation Logic

### Rules
Orders are automatically confirmed if **ALL** conditions are met:

1. ✅ `confidence_score > 0.95` (must be greater than, not equal to)
2. ✅ `payment_status === 'cod'` (Cash on Delivery only)
3. ✅ `is_partial === false` (Not a partial order)

### Flow
```
Order Received from VAPI
    ↓
Check: confidence_score > 0.95 AND payment_status === 'cod'?
    ↓
   YES                    NO
    ↓                     ↓
status = 'confirmed'   status = 'pending'
    ↓                     ↓
Saved to DB           Saved to DB
    ↓                     ↓
Appears in            Appears in
CONFIRMED column      PENDING column
```

---

## Examples

### Example 1: Auto-Confirmed
```json
{
  "confidence_score": 0.98,
  "payment_status": "cod",
  "is_partial": false,
  "items": [...]
}
```
**Result**: ✅ Automatically confirmed → Goes to CONFIRMED column

### Example 2: Stays Pending (Low Confidence)
```json
{
  "confidence_score": 0.92,
  "payment_status": "cod",
  "is_partial": false,
  "items": [...]
}
```
**Result**: ❌ Stays pending → Goes to PENDING column (needs manual confirmation)

### Example 3: Stays Pending (Online Payment)
```json
{
  "confidence_score": 0.98,
  "payment_status": "pending_online",
  "is_partial": false,
  "items": [...]
}
```
**Result**: ❌ Stays pending → Goes to PENDING column (payment must be received first)

### Example 4: Stays Pending (Partial Order)
```json
{
  "confidence_score": 0.98,
  "payment_status": "cod",
  "is_partial": true,
  "items": [...]
}
```
**Result**: ❌ Stays pending → Goes to PENDING column (partial orders need manual handling)

---

## Test Scripts

### test-order.js
Updated with confidence scores:
- Order 1: `0.92` (Pending online payment)
- Order 2: `0.75` (Partial order)
- Order 3: `0.98` (COD - **Auto-confirmed**)
- Order 4: `0.88` (Pending online payment)

### test-attention.js
Updated with confidence scores:
- Order 1: `0.94` (Pending online payment)
- Order 2: `0.68` (Partial order)

### test-confidence.js
Comprehensive confidence testing:
- High confidence COD (0.98) → Confirmed
- Exact 0.95 COD → Pending
- Low confidence COD (0.85) → Pending
- High confidence Online (0.98) → Pending
- No confidence COD → Pending

---

## UI Behavior

### No Visual Distinction
- Auto-confirmed orders appear in the CONFIRMED column
- No special badge or indicator
- Users don't see the confidence score
- Seamless experience - orders just appear confirmed

### Why No Visual Indicator?
1. **Trust**: Staff should trust the system
2. **Simplicity**: Reduces cognitive load
3. **Consistency**: All confirmed orders treated equally
4. **Workflow**: No special handling needed

---

## Server Logs

When an order is auto-confirmed, the server logs:
```
✨ High confidence COD order - auto-confirming (confidence: 0.98)
📥 Received order data: { 
  payment_status: 'cod', 
  is_partial: false, 
  orderType: 'delivery', 
  confidence_score: 0.98, 
  status: 'confirmed' 
}
```

---

## API Integration

### VAPI Webhook Payload
```json
{
  "customer_phone": "+1-555-0123",
  "orderType": "delivery",
  "address": "123 Main St",
  "payment_status": "cod",
  "is_partial": false,
  "confidence_score": 0.98,
  "items": [
    { "name": "Pizza", "quantity": 2 }
  ],
  "special_instructions": "Extra cheese"
}
```

### Response
```json
{
  "success": true,
  "data": {
    "id": 123,
    "order_number": "ORD-ABC123",
    "status": "confirmed",
    "confidence_score": 0.98,
    ...
  },
  "message": "Order created successfully"
}
```

---

## Benefits

### 1. **Efficiency**
- High-confidence orders skip manual confirmation
- Reduces staff workload
- Faster order processing

### 2. **Accuracy**
- Only very confident orders (>0.95) are auto-confirmed
- Threshold ensures quality
- Reduces errors

### 3. **Safety**
- Only applies to COD orders (no payment risk)
- Partial orders still require manual review
- Confidence threshold is conservative

### 4. **Transparency**
- Confidence score stored in database
- Can be analyzed later
- Audit trail maintained

---

## Future Enhancements

### Possible Additions:
1. **Admin Dashboard**: View confidence score distribution
2. **Adjustable Threshold**: Configure auto-confirm threshold
3. **Analytics**: Track auto-confirm success rate
4. **Confidence Display**: Optional toggle to show scores
5. **ML Feedback**: Report incorrect auto-confirmations

---

## Summary

✅ Confidence scores are now stored in the database  
✅ High-confidence COD orders (>0.95) are auto-confirmed  
✅ Test scripts updated with realistic confidence values  
✅ No UI changes - seamless integration  
✅ Server logs show auto-confirmation events  

The system intelligently handles high-confidence orders while maintaining safety and accuracy! 🎯
