const fetch = require('node-fetch');

const API_URL = 'http://localhost:3000/api/orders';

async function createTestOrder(confidence, paymentStatus, description) {
  const orderData = {
    customer_phone: '555-0123',
    orderType: 'delivery',
    address: '123 Test Street',
    payment_status: paymentStatus,
    is_partial: false,
    confidence_score: confidence,
    items: [
      { name: 'Burger', quantity: 2 },
      { name: 'Fries', quantity: 1 }
    ],
    special_instructions: `TEST: ${description}`
  };

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderData)
    });

    const result = await response.json();
    
    if (result.success) {
      console.log(`✅ ${description}`);
      console.log(`   Order: ${result.data.order_number}`);
      console.log(`   Status: ${result.data.status}`);
      console.log(`   Confidence: ${confidence}`);
      console.log(`   Payment: ${paymentStatus}`);
      console.log('');
    } else {
      console.log(`❌ Failed: ${result.error}`);
    }
  } catch (error) {
    console.error(`❌ Error: ${error.message}`);
  }
}

async function runTests() {
  console.log('🧪 Testing Confidence Score Auto-Confirmation');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Test 1: High confidence COD - should auto-confirm
  await createTestOrder(0.98, 'cod', 'High confidence COD (0.98) - Should be CONFIRMED');
  await new Promise(resolve => setTimeout(resolve, 500));

  // Test 2: Exactly 0.95 COD - should NOT auto-confirm (must be > 0.95)
  await createTestOrder(0.95, 'cod', 'Exact 0.95 COD - Should be PENDING');
  await new Promise(resolve => setTimeout(resolve, 500));

  // Test 3: Low confidence COD - should stay pending
  await createTestOrder(0.85, 'cod', 'Low confidence COD (0.85) - Should be PENDING');
  await new Promise(resolve => setTimeout(resolve, 500));

  // Test 4: High confidence but online payment - should stay pending
  await createTestOrder(0.98, 'pending_online', 'High confidence Online Payment (0.98) - Should be PENDING');
  await new Promise(resolve => setTimeout(resolve, 500));

  // Test 5: No confidence score COD - should stay pending
  await createTestOrder(null, 'cod', 'No confidence score COD - Should be PENDING');
  await new Promise(resolve => setTimeout(resolve, 500));

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('✅ Test completed!');
  console.log('📊 Check dashboard to verify:');
  console.log('   - First order should be in CONFIRMED column');
  console.log('   - All others should be in PENDING column');
}

runTests();
