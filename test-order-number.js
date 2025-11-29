// Test the new order number format

const generateOrderNumber = (orderType = 'delivery', customerPhone = null) => {
  // Determine prefix based on order type
  const prefix = orderType === 'takeaway' ? 'TKW' : 'DLY';
  
  // Get current time in 12-hour format with AM/PM
  const now = new Date();
  let hours = now.getHours();
  const minutes = now.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12; // Convert 0 to 12
  const timeStr = `${hours.toString().padStart(2, '0')}${minutes.toString().padStart(2, '0')}${ampm}`;
  
  // Get last 4 digits of phone number or use 0000
  let phoneSuffix = '0000';
  if (customerPhone) {
    // Extract only digits from phone number
    const digits = customerPhone.replace(/\D/g, '');
    if (digits.length >= 4) {
      phoneSuffix = digits.slice(-4);
    }
  }
  
  return `${prefix}-${timeStr}-${phoneSuffix}`;
};

console.log('Testing order number generation:');
console.log('1. Delivery with phone:', generateOrderNumber('delivery', '+1-234-567-8900'));
console.log('2. Takeaway with phone:', generateOrderNumber('takeaway', '9876543210'));
console.log('3. Delivery without phone:', generateOrderNumber('delivery', null));
console.log('4. Takeaway without phone:', generateOrderNumber('takeaway'));
