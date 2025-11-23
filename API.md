# 📡 BitBento API Documentation

Complete API reference for the BitBento Restaurant Order Management System.

## Base URL

```
http://localhost:3000
```

Replace `localhost` with your server IP for remote access.

---

## 🔍 Health Check

### Check Server Status

```http
GET /api/health
```

**Response:**
```json
{
  "status": "ok",
  "message": "Server is running"
}
```

---

## 📦 Orders API

### 1. Get All Orders

Retrieve all orders from the database.

```http
GET /api/orders
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "order_number": "ORD-MIAJ8SBN-GISG4",
      "customer_phone": "+1-555-0101",
      "items": [
        {
          "name": "Margherita Pizza",
          "quantity": 2
        }
      ],
      "special_instructions": "Extra cheese",
      "status": "pending",
      "created_at": "2025-11-22T16:50:00.000Z",
      "updated_at": "2025-11-22T16:50:00.000Z"
    }
  ]
}
```

---

### 2. Get Single Order

Retrieve a specific order by ID.

```http
GET /api/orders/:id
```

**Parameters:**
- `id` (path) - Order ID

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "order_number": "ORD-MIAJ8SBN-GISG4",
    "customer_phone": "+1-555-0101",
    "items": [...],
    "special_instructions": "Extra cheese",
    "status": "pending",
    "created_at": "2025-11-22T16:50:00.000Z",
    "updated_at": "2025-11-22T16:50:00.000Z"
  }
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Order not found"
}
```

---

### 3. Create Order (VAPI Webhook)

Create a new order. This is the endpoint VAPI should call.

```http
POST /api/orders
```

**Request Body:**
```json
{
  "customer_phone": "+1-555-0101",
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
  "special_instructions": "Extra cheese, no croutons"
}
```

**Required Fields:**
- `items` (array) - Must contain at least one item
  - `name` (string) - Item name
  - `quantity` (number) - Item quantity

**Optional Fields:**
- `customer_phone` (string) - Customer phone number
- `special_instructions` (string) - Special requests

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "order_number": "ORD-MIAJ8SBN-GISG4",
    "customer_phone": "+1-555-0101",
    "items": [...],
    "special_instructions": "Extra cheese, no croutons",
    "status": "pending",
    "created_at": "2025-11-22T16:50:00.000Z",
    "updated_at": "2025-11-22T16:50:00.000Z"
  },
  "message": "Order created successfully"
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Items array is required and must not be empty"
}
```

**WebSocket Event:**
When an order is created, all connected terminals receive:
```javascript
socket.on('order:created', (order) => {
  // order object with all details
});
```

---

### 4. Update Order Status

Update the status of an existing order.

```http
PUT /api/orders/:id
```

**Parameters:**
- `id` (path) - Order ID

**Request Body:**
```json
{
  "status": "acknowledged"
}
```

**Valid Status Values:**
- `pending` - New order, not yet acknowledged
- `acknowledged` - Order confirmed by staff
- `preparing` - Order being prepared
- `completed` - Order finished
- `cancelled` - Order cancelled

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "order_number": "ORD-MIAJ8SBN-GISG4",
    "status": "acknowledged",
    ...
  },
  "message": "Order updated successfully"
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Invalid status. Must be one of: pending, acknowledged, preparing, completed, cancelled"
}
```

**WebSocket Event:**
```javascript
socket.on('order:updated', (order) => {
  // updated order object
});
```

---

### 5. Delete Order

Delete an order from the database.

```http
DELETE /api/orders/:id
```

**Parameters:**
- `id` (path) - Order ID

**Response:**
```json
{
  "success": true,
  "message": "Order deleted successfully"
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Order not found"
}
```

**WebSocket Event:**
```javascript
socket.on('order:deleted', (data) => {
  // { id: 1 }
});
```

---

### 6. Get Orders by Status

Filter orders by their status.

```http
GET /api/orders/status/:status
```

**Parameters:**
- `status` (path) - Order status (pending, acknowledged, preparing, completed, cancelled)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "order_number": "ORD-MIAJ8SBN-GISG4",
      "status": "pending",
      ...
    }
  ]
}
```

---

## 📊 Analytics API

### 1. Get Order Statistics

Get order statistics for a date range.

```http
GET /api/analytics/stats?startDate=2025-11-22T00:00:00Z&endDate=2025-11-22T23:59:59Z
```

**Query Parameters:**
- `startDate` (optional) - Start date in ISO format (defaults to today 00:00)
- `endDate` (optional) - End date in ISO format (defaults to today 23:59)

**Response:**
```json
{
  "success": true,
  "data": {
    "total": 25,
    "pending": 3,
    "acknowledged": 5,
    "preparing": 2,
    "completed": 12,
    "cancelled": 3,
    "totalItems": 67
  }
}
```

---

### 2. Get Popular Items

Get the most ordered items.

```http
GET /api/analytics/popular-items?limit=10
```

**Query Parameters:**
- `limit` (optional) - Number of items to return (default: 10)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "name": "Margherita Pizza",
      "count": 45
    },
    {
      "name": "Caesar Salad",
      "count": 32
    }
  ]
}
```

---

### 3. Get Daily Summary

Get a comprehensive summary for today.

```http
GET /api/analytics/summary
```

**Response:**
```json
{
  "success": true,
  "data": {
    "date": "2025-11-22",
    "stats": {
      "total": 25,
      "pending": 3,
      "acknowledged": 5,
      "preparing": 2,
      "completed": 12,
      "cancelled": 3,
      "totalItems": 67
    },
    "avgProcessingTime": 18,
    "popularItems": [
      {
        "name": "Margherita Pizza",
        "count": 45
      }
    ]
  }
}
```

---

### 4. Get Hourly Distribution

Get order count distribution by hour.

```http
GET /api/analytics/hourly
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "hour": "0:00",
      "count": 0
    },
    {
      "hour": "1:00",
      "count": 0
    },
    {
      "hour": "12:00",
      "count": 15
    },
    ...
  ]
}
```

---

## 🔌 WebSocket Events

BitBento uses Socket.IO for real-time communication.

### Connection

```javascript
const socket = io('http://localhost:3000');

socket.on('connect', () => {
  console.log('Connected to server');
});

socket.on('disconnect', () => {
  console.log('Disconnected from server');
});
```

### Events

#### 1. order:created

Emitted when a new order is created.

```javascript
socket.on('order:created', (order) => {
  console.log('New order:', order);
  // order object with all details
});
```

#### 2. order:updated

Emitted when an order is updated.

```javascript
socket.on('order:updated', (order) => {
  console.log('Order updated:', order);
  // updated order object
});
```

#### 3. order:deleted

Emitted when an order is deleted.

```javascript
socket.on('order:deleted', (data) => {
  console.log('Order deleted:', data.id);
  // { id: 1 }
});
```

---

## 🧪 Testing Examples

### Using cURL

**Create an order:**
```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customer_phone": "+1234567890",
    "items": [
      {"name": "Pizza", "quantity": 2}
    ],
    "special_instructions": "Extra cheese"
  }'
```

**Update order status:**
```bash
curl -X PUT http://localhost:3000/api/orders/1 \
  -H "Content-Type: application/json" \
  -d '{"status": "acknowledged"}'
```

**Get all orders:**
```bash
curl http://localhost:3000/api/orders
```

**Delete an order:**
```bash
curl -X DELETE http://localhost:3000/api/orders/1
```

### Using JavaScript (fetch)

```javascript
// Create order
const response = await fetch('http://localhost:3000/api/orders', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    customer_phone: '+1234567890',
    items: [
      { name: 'Pizza', quantity: 2 }
    ],
    special_instructions: 'Extra cheese'
  })
});

const result = await response.json();
console.log(result);
```

### Using Node.js Test Script

```bash
node test-order.js
```

---

## 🔒 Error Handling

All endpoints return errors in this format:

```json
{
  "success": false,
  "error": "Error message here"
}
```

**Common HTTP Status Codes:**
- `200` - Success
- `201` - Created (for POST requests)
- `400` - Bad Request (invalid data)
- `404` - Not Found
- `500` - Internal Server Error

---

## 📝 Notes

1. **Order Numbers** are automatically generated in format: `ORD-[TIMESTAMP]-[RANDOM]`
2. **Timestamps** are stored in ISO 8601 format (UTC)
3. **Items** are stored as JSON arrays
4. **Real-time updates** are pushed via WebSocket to all connected terminals
5. **Database** is SQLite, stored in `data/orders.db`

---

## 🚀 Rate Limits

Currently, there are no rate limits. For production use, consider implementing:
- Rate limiting middleware (e.g., express-rate-limit)
- Authentication for sensitive endpoints
- CORS restrictions

---

## 📞 Support

For API issues:
1. Check server logs in terminal
2. Verify request format matches documentation
3. Test with curl or Postman
4. Check network connectivity

---

**Last Updated:** 2025-11-22
