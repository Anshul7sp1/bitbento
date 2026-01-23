#!/usr/bin/env node
// Unified test script for BitBento Order System
// Creates test orders without cleaning database
// Run with: node test-unified.js
// To clean database: npm run reset-db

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
      customer_name: 'John Smith',
      phone: '+91-98765-43210',
      address: {
        street: '123 Main St',
        suburb: 'Bangalore',
        postcode: '560001',
        unit: 'Apt 5',
        delivery_notes: 'Ring doorbell'
      },
      order_type: 'delivery',
      items: [
        { category: 'pizza', name: 'Margherita Pizza', size: 'large', quantity: 2, price: 12.99 },
        { category: 'side', name: 'Caesar Salad', size: 'regular', quantity: 1, price: 7.99 },
        { category: 'side', name: 'Garlic Bread', size: 'regular', quantity: 1, price: 5.99 }
      ],
      payment_method: 'cash',
      total_amount: 39.96,
      special_instructions: 'Extra cheese on pizza',
      is_partial: false,
    },
    {
      customer_name: 'Sarah Johnson',
      phone: '+91-98765-11111',
      address: {
        street: '456 Park Ave',
        suburb: 'Mumbai',
        postcode: '400001'
      },
      order_type: 'pickup',
      items: [
        { category: 'pizza', name: 'Chicken Burger', size: 'regular', quantity: 1, price: 8.99 },
        { category: 'side', name: 'French Fries', size: 'large', quantity: 2, price: 3.99 }
      ],
      payment_method: 'cash',
      total_amount: 16.97,
      special_instructions: null,
      is_partial: false,
    },
    {
      customer_name: 'Mike Brown',
      phone: '+91-98765-22222',
      address: {
        street: '789 Oak Avenue',
        suburb: 'Delhi',
        postcode: '110001'
      },
      order_type: 'delivery',
      items: [
        { category: 'pasta', name: 'Spaghetti Carbonara', size: 'regular', quantity: 1, price: 14.99 },
        { category: 'side', name: 'Tiramisu', size: 'regular', quantity: 2, price: 6.99 }
      ],
      payment_method: 'cash',
      total_amount: 28.97,
      special_instructions: null,
      is_partial: false,
    },
    {
      customer_name: 'Emily Davis',
      phone: '+91-98765-33333',
      address: {
        street: '321 Elm Street',
        suburb: 'Chennai',
        postcode: '600001',
        delivery_notes: 'Leave at door'
      },
      order_type: 'delivery',
      items: [
        { 
          category: 'pizza', 
          name: 'Pepperoni Pizza', 
          size: 'large', 
          quantity: 1, 
          price: 15.99,
          toppings: ['extra cheese', 'pepperoni', 'mushrooms'],
          notes: 'Extra crispy crust'
        },
        { 
          category: 'pizza', 
          name: 'Vegetarian Pizza', 
          size: 'small', 
          quantity: 1, 
          price: 9.99,
          toppings: ['bell peppers', 'onions', 'olives', 'tomatoes'],
          notes: 'Light cheese'
        },
        { category: 'drink', name: 'Coca Cola', size: 'large', quantity: 2, price: 2.99 }
      ],
      payment_method: 'cash',
      total_amount: 34.95,
      special_instructions: 'Please call on arrival',
      is_partial: false,
    },
    {
      customer_name: 'David Wilson',
      phone: '+91-98765-44444',
      address: {
        street: '555 Pine Road',
        suburb: 'Pune',
        postcode: '411001',
        unit: 'Building B, Floor 3'
      },
      order_type: 'pickup',
      items: [
        { 
          category: 'pasta', 
          name: 'Fettuccine Alfredo', 
          size: 'large', 
          quantity: 2, 
          price: 16.99,
          toppings: ['grilled chicken', 'extra parmesan'],
          notes: 'Extra sauce on the side'
        },
        { category: 'side', name: 'Garlic Knots', size: 'regular', quantity: 3, price: 4.99 },
        { category: 'side', name: 'Mozzarella Sticks', size: 'regular', quantity: 1, price: 6.99 },
        { category: 'drink', name: 'Sprite', size: 'regular', quantity: 2, price: 1.99 }
      ],
      payment_method: 'cash',
      total_amount: 55.92,
      special_instructions: 'Pickup at 7:30 PM',
      is_partial: false,
    },
    {
      customer_name: 'Lisa Anderson',
      phone: '+91-98765-55555',
      address: {
        street: '888 Maple Drive',
        suburb: 'Hyderabad',
        postcode: '500001'
      },
      order_type: 'delivery',
      items: [
        { 
          category: 'pizza', 
          name: 'BBQ Chicken Pizza', 
          size: 'large', 
          quantity: 1, 
          price: 17.99,
          toppings: ['bbq sauce', 'chicken', 'red onions', 'cilantro'],
          notes: 'Well done'
        },
        { 
          category: 'pizza', 
          name: 'Hawaiian Pizza', 
          size: 'small', 
          quantity: 1, 
          price: 10.99,
          toppings: ['ham', 'pineapple', 'extra cheese']
        },
        { category: 'side', name: 'Buffalo Wings', size: 'large', quantity: 1, price: 12.99, notes: 'Extra spicy' },
        { category: 'side', name: 'Onion Rings', size: 'regular', quantity: 1, price: 5.99 },
        { category: 'drink', name: 'Lemonade', size: 'large', quantity: 3, price: 2.49 }
      ],
      payment_method: 'cash',
      total_amount: 63.42,
      special_instructions: 'Extra napkins and plates please',
      is_partial: false,
    }
  ],
  
  attention: [
    {
      customer_name: 'Test User 1',
      phone: '+91-98765-99999',
      address: {
        street: '999 Test Street',
        suburb: 'Delhi',
        postcode: '110099'
      },
      order_type: 'delivery',
      items: [
        { category: 'pizza', name: 'Test Pizza', size: 'large', quantity: 1, price: 15.99 }
      ],
      payment_method: 'card',
      total_amount: 15.99,
      special_instructions: 'TEST - Pending Online Payment',
      is_partial: false,
    },
    {
      customer_name: 'Test User 2',
      phone: '+91-98765-88888',
      address: {
        street: '888 Test Ave',
        suburb: 'Mumbai',
        postcode: '400088'
      },
      order_type: 'pickup',
      items: [
        { category: 'pizza', name: 'Test Burger', size: 'regular', quantity: 1, price: 9.99 }
      ],
      payment_method: 'cash',
      total_amount: 9.99,
      special_instructions: 'TEST - Partial Order (Agent transferred to human)',
      is_partial: true,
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
      console.log(`   Status: ${result.data.status}`);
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
  };
  
  try {
    // Step 1: Cleanup (DISABLED - orders will accumulate)
    // await cleanupDatabase();
    console.log('⚠️  Database cleanup DISABLED - orders will accumulate');
    console.log('   Use "npm run reset-db" to manually clean database\n');
    
    // Step 2: Run test suites
    results.standard = await runTestSuite('Standard', testOrders.standard);
    results.attention = await runTestSuite('Attention', testOrders.attention);
    
    // Step 3: Summary
    console.log('\n' + '='.repeat(50));
    console.log('📊 TEST SUMMARY');
    console.log('='.repeat(50));
    console.log('');
    
    const totalOrders = Object.values(results).reduce((sum, r) => sum + r.total, 0);
    const totalSuccess = Object.values(results).reduce((sum, r) => sum + r.success, 0);
    
    console.log(`Standard Orders:   ${results.standard.success}/${results.standard.total} ✅`);
    console.log(`Attention Orders:  ${results.attention.success}/${results.attention.total} ✅`);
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
