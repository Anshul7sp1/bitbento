#!/usr/bin/env node
// Unified test script for BitBento Order System
// Cleans database and runs comprehensive tests
// Run with: node test-unified.js

const http = require('http');
const path = require('path');

// Configuration
const API_BASE = 'http://localhost:3000';
const DELAY_BETWEEN_ORDERS = 1000; // ms

// ============================================
// DATABASE CLEANUP
// ============================================

async function cleanupDatabase() {
  console.log('🧹 Cleaning up database...');
  
  try {
    // Get all orders
    const orders = await makeRequest('GET', '/api/orders');
    
    if (orders.success && orders.data.length > 0) {
      console.log(`   Found ${orders.data.length} existing orders`);
      
      // Delete each order
      for (const order of orders.data) {
        await makeRequest('DELETE', `/api/orders/${order.id}`);
      }
      
      console.log(`   ✅ Deleted ${orders.data.length} orders`);
    } else {
      console.log('   ✅ Database is already clean');
    }
    
    console.log('');
  } catch (error) {
    console.error('   ❌ Error cleaning database:', error.message);
    throw error;
  }
}

// ============================================
// TEST DATA
// ============================================

const testOrders = {
  standard: [
    {
      customer_phone: '+91-98765-43210',
      items: [
        { name: 'Margherita Pizza', quantity: 2 },
        { name: 'Caesar Salad', quantity: 1 },
        { name: 'Garlic Bread', quantity: 1 }
      ],
      special_instructions: 'Extra cheese on pizza',
      orderType: 'delivery',
      address: '123 Main St, Bangalore',
      payment_status: 'cod',
      is_partial: false,
      confidence_score: 0.92
    },
    {
      customer_phone: '+91-98765-11111',
      items: [
        { name: 'Chicken Burger', quantity: 1 },
        { name: 'French Fries', quantity: 2 }
      ],
      special_instructions: null,
      orderType: 'takeaway',
      payment_status: 'cod',
      is_partial: false,
      confidence_score: 0.98
    },
    {
      customer_phone: '+91-98765-22222',
      items: [
        { name: 'Spaghetti Carbonara', quantity: 1 },
        { name: 'Tiramisu', quantity: 2 }
      ],
      special_instructions: null,
      orderType: 'delivery',
      address: '456 Oak Avenue, Mumbai',
      payment_status: 'cod',
      is_partial: false,
      confidence_score: 0.88
    }
  ],
  
  attention: [
    {
      customer_phone: '+91-98765-99999',
      orderType: 'delivery',
      address: '999 Test Street, Delhi',
      payment_status: 'pending_online',
      is_partial: false,
      items: [
        { name: 'Test Pizza', quantity: 1 }
      ],
      special_instructions: 'TEST - Pending Online Payment',
      confidence_score: 0.94
    },
    {
      customer_phone: '+91-98765-88888',
      orderType: 'takeaway',
      payment_status: 'cod',
      is_partial: true,
      items: [
        { name: 'Test Burger', quantity: 1 }
      ],
      special_instructions: 'TEST - Partial Order (Agent transferred to human)',
      confidence_score: 0.68
    }
  ],
  
  confidence: [
    {
      customer_phone: '+91-98765-77777',
      orderType: 'delivery',
      address: '123 Test Street, Chennai',
      payment_status: 'cod',
      is_partial: false,
      confidence_score: 0.98,
      items: [
        { name: 'Burger', quantity: 2 },
        { name: 'Fries', quantity: 1 }
      ],
      special_instructions: 'TEST: High confidence COD (0.98) - Should be CONFIRMED'
    },
    {
      customer_phone: '+91-98765-66666',
      orderType: 'delivery',
      address: '456 Test Road, Pune',
      payment_status: 'cod',
      is_partial: false,
      confidence_score: 0.85,
      items: [
        { name: 'Pizza', quantity: 1 }
      ],
      special_instructions: 'TEST: Low confidence COD (0.85) - Should be PENDING'
    },
    {
      customer_phone: '+91-98765-55555',
      orderType: 'takeaway',
      payment_status: 'pending_online',
      is_partial: false,
      confidence_score: 0.98,
      items: [
        { name: 'Pasta', quantity: 1 }
      ],
      special_instructions: 'TEST: High confidence Online Payment - Should be PENDING'
    }
  ]
};

// ============================================
// HTTP HELPER
// ============================================

function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, API_BASE);
    const postData = data ? JSON.stringify(data) : null;
    
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };
    
    if (postData) {
      options.headers['Content-Length'] = Buffer.byteLength(postData);
    }
    
    const req = http.request(options, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        try {
          const result = JSON.parse(responseData);
          resolve(result);
        } catch (error) {
          reject(new Error(`Failed to parse response: ${responseData}`));
        }
      });
    });
    
    req.on('error', (error) => {
      reject(error);
    });
    
    if (postData) {
      req.write(postData);
    }
    
    req.end();
  });
}

// ============================================
// TEST EXECUTION
// ============================================

async function createOrder(orderData, index, total, category) {
  try {
    const result = await makeRequest('POST', '/api/orders', orderData);
    
    if (result.success) {
      console.log(`✅ [${category}] Order ${index + 1}/${total} created: ${result.data.order_number}`);
      console.log(`   Items: ${result.data.items.map(item => `${item.name} x${item.quantity}`).join(', ')}`);
      console.log(`   Phone: ${result.data.customer_phone}`);
      console.log(`   Type: ${result.data.orderType} | Payment: ${result.data.payment_status}`);
      console.log(`   Status: ${result.data.status} | Confidence: ${result.data.confidence_score || 'N/A'}`);
      if (result.data.special_instructions) {
        console.log(`   Note: ${result.data.special_instructions}`);
      }
      console.log('');
      return true;
    } else {
      console.error(`❌ Failed to create order ${index + 1}: ${result.error}`);
      return false;
    }
  } catch (error) {
    console.error(`❌ Error creating order ${index + 1}:`, error.message);
    return false;
  }
}

async function runTestSuite(category, orders) {
  console.log(`\n${'='.repeat(50)}`);
  console.log(`📦 ${category.toUpperCase()} ORDERS`);
  console.log('='.repeat(50));
  console.log('');
  
  let successCount = 0;
  
  for (let i = 0; i < orders.length; i++) {
    const success = await createOrder(orders[i], i, orders.length, category);
    if (success) successCount++;
    
    // Wait between orders
    if (i < orders.length - 1) {
      await new Promise(resolve => setTimeout(resolve, DELAY_BETWEEN_ORDERS));
    }
  }
  
  return { total: orders.length, success: successCount };
}

async function runAllTests() {
  console.log('🧪 BitBento Unified Test Suite');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('');
  
  const results = {
    standard: { total: 0, success: 0 },
    attention: { total: 0, success: 0 },
    confidence: { total: 0, success: 0 }
  };
  
  try {
    // Step 1: Cleanup
    await cleanupDatabase();
    
    // Step 2: Run test suites
    results.standard = await runTestSuite('Standard', testOrders.standard);
    results.attention = await runTestSuite('Attention', testOrders.attention);
    results.confidence = await runTestSuite('Confidence', testOrders.confidence);
    
    // Step 3: Summary
    console.log('\n' + '='.repeat(50));
    console.log('📊 TEST SUMMARY');
    console.log('='.repeat(50));
    console.log('');
    
    const totalOrders = Object.values(results).reduce((sum, r) => sum + r.total, 0);
    const totalSuccess = Object.values(results).reduce((sum, r) => sum + r.success, 0);
    
    console.log(`Standard Orders:   ${results.standard.success}/${results.standard.total} ✅`);
    console.log(`Attention Orders:  ${results.attention.success}/${results.attention.total} ✅`);
    console.log(`Confidence Orders: ${results.confidence.success}/${results.confidence.total} ✅`);
    console.log('');
    console.log(`Total: ${totalSuccess}/${totalOrders} orders created successfully`);
    console.log('');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ Test suite completed!');
    console.log('');
    console.log('📊 Check the dashboard at http://localhost:3000');
    console.log('');
    console.log('Expected results:');
    console.log('  • Kanban board shows today\'s orders');
    console.log('  • High confidence COD orders auto-confirmed');
    console.log('  • Attention orders show red pulsing cards');
    console.log('  • Popup windows for attention orders (if not blocked)');
    console.log('  • Order IDs in format: DLY-0205PM-3210 or TKW-1130AM-8900');
    
  } catch (error) {
    console.error('\n❌ Test suite failed:', error.message);
    process.exit(1);
  }
}

// ============================================
// MAIN
// ============================================

// Check if server is running first
http.get(`${API_BASE}/api/health`, (res) => {
  if (res.statusCode === 200) {
    runAllTests();
  } else {
    console.error('❌ Server is not responding correctly');
    process.exit(1);
  }
}).on('error', (error) => {
  console.error('❌ Cannot connect to server. Make sure the server is running on port 3000');
  console.error('   Run: node server/index.js');
  process.exit(1);
});
