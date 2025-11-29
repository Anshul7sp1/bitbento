// Quick test for attention orders
const http = require('http');

const attentionOrders = [
  {
    customer_phone: '+1-555-9999',
    orderType: 'delivery',
    address: '999 Test Street',
    payment_status: 'pending_online',
    is_partial: false,
    items: [
      { name: 'Test Pizza', quantity: 1 }
    ],
    special_instructions: 'TEST ORDER - Pending Online Payment',
    confidence_score: 0.94
  },
  {
    customer_phone: '+1-555-8888',
    orderType: 'takeaway',
    payment_status: 'cod',
    is_partial: true,
    items: [
      { name: 'Test Burger', quantity: 1 }
    ],
    special_instructions: 'TEST ORDER - Partial Order (Agent transferred to human)',
    confidence_score: 0.68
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
  console.log('🧪 Testing Attention System');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  for (let i = 0; i < attentionOrders.length; i++) {
    try {
      const result = await createOrder(attentionOrders[i]);
      
      if (result.success) {
        console.log(`✅ Attention Order ${i + 1} created: ${result.data.order_number}`);
        console.log(`   Type: ${result.data.orderType}`);
        console.log(`   Payment: ${result.data.payment_status}`);
        console.log(`   Partial: ${result.data.is_partial ? 'YES' : 'NO'}`);
        console.log(`   Note: ${result.data.special_instructions}`);
        console.log('');
      }
      
      await new Promise(resolve => setTimeout(resolve, 2000));
      
    } catch (error) {
      console.error(`❌ Error creating order ${i + 1}:`, error.message);
    }
  }
  
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('✅ Test completed!');
  console.log('📊 Check dashboard - you should see:');
  console.log('   1. Red pulsing cards');
  console.log('   2. "NEEDS ATTENTION" badges');
  console.log('   3. Popup windows (if not blocked)');
  console.log('   4. Flashing payment status');
}

runTests();
