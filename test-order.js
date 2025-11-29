// Test script to create sample orders
// Run with: node test-order.js

const http = require('http');

const sampleOrders = [
  {
    customer_phone: '+1-555-0101',
    items: [
      { name: 'Margherita Pizza', quantity: 2 },
      { name: 'Caesar Salad', quantity: 1 },
      { name: 'Garlic Bread', quantity: 1 }
    ],
    special_instructions: 'Extra cheese on pizza, no croutons in salad',
    orderType: "delivery",
    address: "123 Main St, Anytown, USA",
    payment_status: "pending_online",
    is_partial: false,
    confidence_score: 0.92
  },
  {
    customer_phone: '+1-555-0102',
    items: [
      { name: 'Chicken Burger', quantity: 1 },
      { name: 'French Fries', quantity: 2 }
    ],
    special_instructions: 'No onions - PARTIAL ORDER: Customer will call back for drinks',
    orderType: "takeaway",
    payment_status: "cod",
    is_partial: true,
    confidence_score: 0.75
  },
  {
    customer_phone: '+1-555-0103',
    items: [
      { name: 'Spaghetti Carbonara', quantity: 1 },
      { name: 'Tiramisu', quantity: 2 }
    ],
    special_instructions: null,
    orderType: "delivery",
    address: "456 Oak Avenue",
    payment_status: "cod",
    is_partial: false,
    confidence_score: 0.98
  },
  {
    customer_phone: '+1-555-0104',
    items: [
      { name: 'Vegetable Spring Rolls', quantity: 3 },
      { name: 'Pad Thai', quantity: 1 },
      { name: 'Mango Sticky Rice', quantity: 1 }
    ],
    special_instructions: 'Make it spicy!',
    orderType: "delivery",
    address: "789 Pine Road, Building C",
    payment_status: "pending_online",
    is_partial: false,
    confidence_score: 0.88
  },
  {
    customer_phone: '+1-555-0105',
    items: [
      { name: 'Grilled Salmon', quantity: 1 },
      { name: 'Steamed Vegetables', quantity: 1 },
      { name: 'Lemon Water', quantity: 1 }
    ],
    special_instructions: 'Low sodium, please',
    orderType: "takeaway",
    payment_status: "cod",
    is_partial: false
  }
];

function createOrder(orderData) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(orderData);
    
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/orders',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
      }
    };
    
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
          reject(error);
        }
      });
    });
    
    req.on('error', (error) => {
      reject(error);
    });
    
    req.write(data);
    req.end();
  });
}

async function runTests() {
  console.log('🧪 BitBento Order Testing Script');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  console.log('Creating sample orders...\n');
  
  for (let i = 0; i < sampleOrders.length; i++) {
    try {
      const result = await createOrder(sampleOrders[i]);
      
      if (result.success) {
        console.log(`✅ Order ${i + 1}/${sampleOrders.length} created: ${result.data.order_number}`);
        console.log(`   Items: ${result.data.items.map(item => `${item.name} x${item.quantity}`).join(', ')}`);
        console.log(`   Phone: ${result.data.customer_phone}`);
        if (result.data.special_instructions) {
          console.log(`   Note: ${result.data.special_instructions}`);
        }
        console.log('');
      } else {
        console.error(`❌ Failed to create order ${i + 1}: ${result.error}`);
      }
      
      // Wait 1 second between orders to simulate real-world scenario
      await new Promise(resolve => setTimeout(resolve, 1000));
      
    } catch (error) {
      console.error(`❌ Error creating order ${i + 1}:`, error.message);
    }
  }
  
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('✅ Test completed!');
  console.log('📊 Check the dashboard at http://localhost:3000');
}

// Check if server is running first
http.get('http://localhost:3000/api/health', (res) => {
  if (res.statusCode === 200) {
    runTests();
  } else {
    console.error('❌ Server is not responding correctly');
  }
}).on('error', (error) => {
  console.error('❌ Cannot connect to server. Make sure the server is running on port 3000');
  console.error('   Run: npm start');
});
