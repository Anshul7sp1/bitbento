# Thermal Printer Integration

## Overview
Automatic thermal receipt printing has been integrated into the BitBento order management system. Receipts are automatically printed to all thermal printers on the network whenever an order is confirmed.

## How It Works

### Automatic Printing Triggers

Receipts are printed automatically in two scenarios:

1. **New Order with Auto-Confirmation**
   - When a new order arrives with high confidence (>0.95) and COD payment
   - The order is automatically confirmed and printed immediately

2. **Manual Confirmation**
   - When a pending order is manually confirmed by staff
   - The receipt is printed as soon as the status changes to "confirmed"

### Printer Discovery

The system automatically discovers all thermal printers on your local network:
- Scans the local subnet for devices on port 9100 (ESC/POS standard)
- Prints to ALL discovered printers simultaneously
- Non-blocking operation - doesn't slow down order processing

## Files Modified

### `server/printOrderReceipt.js` (NEW)
- Standalone thermal printer module
- Discovers printers on network
- Formats and prints receipts
- Handles multiple printers simultaneously

### `server/index.js` (MODIFIED)
- Added `printOrderReceipt` import
- Added `convertOrderToPrintFormat()` helper function
- Added `printOrder()` function
- Integrated printing in POST `/api/orders` endpoint
- Integrated printing in PUT `/api/orders/:id` endpoint

## Receipt Format

The receipt includes:
- Restaurant name and details
- Order type (DELIVERY/PICK UP)
- Date and time
- Order number
- Customer information
- Itemized list with prices
- Subtotal, GST, and total
- Payment method
- "PAID" banner (in red if printer supports it)

## Configuration

### Restaurant Details

Edit the `convertOrderToPrintFormat()` function in `server/index.js` to customize:

```javascript
restaurantName: "BITBENTO",  // Change to your restaurant name
address: "Your Restaurant Address",  // Your address
phone: "PH: Your Phone Number",  // Your phone
abn: "ABN: Your ABN",  // Your ABN
```

### Network Configuration

The printer discovery automatically detects your local network subnet. If you need to customize:

1. Edit `server/printOrderReceipt.js`
2. Modify the `discoverPrinters()` function
3. Change the subnet scanning range if needed

## Dependencies

### NPM Package
- `node-thermal-printer` (v4.4.0+)
- Installed automatically with: `npm install node-thermal-printer`

### Printer Requirements
- ESC/POS compatible thermal printer
- Connected to network (WiFi or Ethernet)
- Listening on port 9100 (standard ESC/POS port)
- 80mm paper width recommended

## Supported Printers

Compatible with most ESC/POS thermal printers including:
- Epson TM series
- Star Micronics
- Citizen
- Bixolon
- And most generic ESC/POS printers

## Testing

### Test Printer Discovery

```javascript
const { discoverPrinters } = require('./server/printOrderReceipt');

discoverPrinters().then(printers => {
  console.log('Found printers:', printers);
});
```

### Test Receipt Printing

1. Create a test order through the dashboard
2. Confirm the order
3. Check your thermal printers for output

## Troubleshooting

### No Printers Found
- Ensure printers are on the same network
- Check printer is powered on
- Verify printer is configured for network printing
- Check firewall settings (port 9100 must be open)

### Print Errors
- Check printer paper
- Verify printer is online
- Check network connectivity
- Review server console for error messages

### Partial Printing
- Some printers may not support all features (e.g., red text)
- Basic receipt will still print correctly
- Check printer manual for supported ESC/POS commands

## Console Output

When printing occurs, you'll see:
```
🖨️  Printing order DLY-0205PM-1234 to all printers...
Scanning subnet: 192.168.1.x for printers on port 9100...
Found printer at 192.168.1.100:9100
Printing to 192.168.1.100:9100...
✓ Successfully printed to 192.168.1.100
✅ Order DLY-0205PM-1234 printed to 1 printer(s)
```

## Performance

- Printer discovery: ~5-10 seconds (runs asynchronously)
- Print job: ~1-2 seconds per printer
- Non-blocking: Order processing continues immediately
- Errors are logged but don't affect order creation

## Future Enhancements

Possible improvements:
- Cache discovered printers to speed up subsequent prints
- Add printer configuration UI in admin panel
- Support for custom receipt templates
- Print order updates (fulfilled, cancelled)
- Reprint functionality from dashboard
- Printer status monitoring

## Security Notes

- Printer communication is unencrypted (standard ESC/POS)
- Only works on local network
- No authentication required for printers
- Ensure network is secured

## Support

For issues or questions:
1. Check server console logs
2. Verify printer compatibility
3. Test printer with manufacturer's tools first
4. Review `printOrderReceipt.js` comments for detailed documentation
