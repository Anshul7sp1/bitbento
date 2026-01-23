/**
 * ============================================================================
 * THERMAL PRINTER ORDER RECEIPT FUNCTION
 * ============================================================================
 * 
 * A standalone function to print restaurant order receipts to all thermal 
 * printers available on the network. Replicates the exact format from 
 * Presto Pasta & Pizza receipts.
 * 
 * ============================================================================
 * REQUIRED NPM PACKAGES:
 * ============================================================================
 * 
 * Install these packages before using this function:
 * 
 * npm install node-thermal-printer
 * 
 * Package Details:
 * - node-thermal-printer: ^4.4.0 or higher
 *   Purpose: ESC/POS thermal printer communication and formatting
 *   Supports: Network, USB, and Serial printers
 * 
 * ============================================================================
 * USAGE EXAMPLE:
 * ============================================================================
 * 
 * const { printOrderReceipt } = require('./printOrderReceipt');
 * 
 * const orderData = {
 *   restaurantName: "PRESTO PASTA & PIZZA",
 *   address: "4 HOOKARET ST COBRAM",
 *   phone: "PH: 03 58 722 019",
 *   abn: "ABN: 49268587005",
 *   orderType: "DELIVERY",
 *   date: "25/11/25",
 *   time: "4:52 PM",
 *   orderNumber: "458534",
 *   takenBy: "ABBEY",
 *   estimatedTime: "5:49 PM",
 *   isAsap: true,
 *   customerName: "Luke Miller",
 *   customerPhone: "0491 319 064",
 *   customerAddress: "18 Brooks HV",
 *   customerSuburb: "BAROOGA",
 *   items: [
 *     {
 *       name: "FAM Aussie",
 *       price: 25.00,
 *       modifiers: []
 *     }
 *   ],
 *   subtotal: 25.00,
 *   gst: 2.27,
 *   total: 25.00,
 *   tendered: 25.00,
 *   change: 0.00,
 *   paymentMethod: "CASH",
 *   isPaid: true,
 *   footerMessage: "ENJOY YOUR MEAL!"
 * };
 * 
 * await printOrderReceipt(orderData);
 * 
 * ============================================================================
 * FEATURES:
 * ============================================================================
 * 
 * - Automatically discovers all thermal printers on the network (port 9100)
 * - Prints to ALL discovered printers simultaneously
 * - Exact replica of Presto Pasta & Pizza receipt format
 * - Supports DELIVERY, SHOP, and PICK UP order types
 * - Handles item modifiers (add-ons, removals)
 * - Calculates and displays GST
 * - Shows payment information
 * - Decorative hash borders for emphasis
 * - Proper text alignment and spacing
 * 
 * ============================================================================
 */

const { ThermalPrinter, PrinterTypes } = require('node-thermal-printer');
const net = require('net');
const os = require('os');

/**
 * Discovers thermal printers on the local network
 * Scans the local subnet for devices listening on port 9100 (ESC/POS standard)
 * 
 * @returns {Promise<Array>} Array of printer objects with ip and port
 */
async function discoverPrinters() {
  const printers = [];
  
  return new Promise((resolve) => {
    // Get local IP address
    const interfaces = os.networkInterfaces();
    let localIP = null;
    
    // Find the first non-internal IPv4 address
    for (const name of Object.keys(interfaces)) {
      for (const iface of interfaces[name]) {
        if (iface.family === 'IPv4' && !iface.internal) {
          localIP = iface.address;
          break;
        }
      }
      if (localIP) break;
    }

    if (!localIP) {
      console.log('Could not determine local IP, using default range 192.168.1.x');
      localIP = '192.168.1.1';
    }

    const subnet = localIP.substring(0, localIP.lastIndexOf('.'));
    console.log(`Scanning subnet: ${subnet}.x for printers on port 9100...`);

    let completed = 0;
    const total = 254;

    // Scan IPs from .1 to .254
    for (let i = 1; i <= 254; i++) {
      const testIP = `${subnet}.${i}`;
      
      const socket = new net.Socket();
      socket.setTimeout(500);

      socket.on('connect', () => {
        console.log(`✓ Found printer at ${testIP}:9100`);
        printers.push({
          ip: testIP,
          port: 9100
        });
        socket.destroy();
      });

      socket.on('timeout', () => {
        socket.destroy();
      });

      socket.on('error', () => {
        // Silently ignore connection errors
      });

      socket.on('close', () => {
        completed++;
        if (completed === total) {
          console.log(`Scan complete. Found ${printers.length} printer(s)`);
          resolve(printers);
        }
      });

      socket.connect(9100, testIP);
    }
  });
}

/**
 * Formats a line with item name and price, properly aligned
 * 
 * @param {string} item - Item name
 * @param {string} price - Price string
 * @param {number} lineWidth - Total line width (default 42 for 80mm paper)
 * @returns {string} Formatted line
 */
function formatItemLine(item, price, lineWidth = 42) {
  const priceWidth = price.length;
  const itemWidth = lineWidth - priceWidth;
  
  const itemStr = item.length > itemWidth 
    ? item.substring(0, itemWidth)
    : item.padEnd(itemWidth);
  
  return `${itemStr}${price}`;
}

/**
 * Creates the receipt content for a restaurant order
 * 
 * @param {ThermalPrinter} printer - Thermal printer instance
 * @param {Object} orderData - Order data object
 */
function createReceipt(printer, orderData) {
  // ========== HEADER ==========
  printer.alignLeft();
  printer.println(orderData.restaurantName);
  printer.println(orderData.address);
  
  // Phone and ABN on separate lines
  printer.println(orderData.phone);
  printer.print("TAX INVOICE");
  
  // Calculate spacing for ABN to right-align
  const taxInvoiceLen = "TAX INVOICE".length;
  const abnLen = orderData.abn.length;
  const spacing = 42 - taxInvoiceLen - abnLen;
  printer.print(" ".repeat(spacing > 0 ? spacing : 1));
  printer.println(orderData.abn);
  
  printer.newLine();
  
  // ========== ORDER TYPE BANNER (RED) ==========
  // Enable red color: ESC r 1
  printer.append(Buffer.from([0x1B, 0x72, 0x01]));
  
  printer.println("##########################################");
  
  // Center the order type text
  const orderTypeText = `  ${orderData.orderType.toUpperCase()}  `;
  const hashCount = Math.floor((42 - orderTypeText.length) / 2);
  printer.println("#".repeat(hashCount) + orderTypeText + "#".repeat(hashCount));
  
  printer.println("##########################################");
  
  // Disable red color: ESC r 0
  printer.append(Buffer.from([0x1B, 0x72, 0x00]));
  
  // ========== ORDER METADATA ==========
  // Date and Time on same line
  const dateStr = `Date: ${orderData.date}`;
  const timeStr = `Time: ${orderData.time}`;
  const dateTimeSpacing = 42 - dateStr.length - timeStr.length;
  printer.println(dateStr + " ".repeat(dateTimeSpacing) + timeStr);
  
  // Order number and Taken by on same line
  const orderStr = `Order: ${orderData.orderNumber}`;
  const takenByStr = `TakenBy: ${orderData.takenBy}`;
  const orderSpacing = 42 - orderStr.length - takenByStr.length;
  printer.println(orderStr + " ".repeat(orderSpacing) + takenByStr);
  
  printer.newLine();
  
  // Estimated time
  const estType = orderData.orderType === "DELIVERY" ? "Delivery" : 
                  orderData.orderType === "PICK UP" ? "Pickup" : "Time";
  const asapText = orderData.isAsap ? " (ASAP)" : "";
  printer.println(`Est ${estType} Time: ${orderData.estimatedTime}${asapText}`);
  
  // ========== SEPARATOR ==========
  printer.drawLine();
  
  // ========== CUSTOMER DETAILS ==========
  printer.alignCenter();
  printer.println("Customer Details");
  printer.alignLeft();
  
  // Customer name and phone
  const customerName = orderData.customerName || orderData.customer_name || 'Customer';
  const customerPhone = orderData.customerPhone || orderData.customer_phone || '';
  
  if (customerPhone) {
    printer.println(`${customerName} ${customerPhone}`);
  } else {
    printer.println(customerName);
  }
  
  // Address (support both legacy and new structured format)
  if (orderData.orderType === "DELIVERY") {
    // New structured address format
    if (orderData.street || orderData.suburb) {
      if (orderData.unit) {
        printer.println(orderData.unit);
      }
      if (orderData.street) {
        printer.println(orderData.street);
      }
      if (orderData.suburb || orderData.postcode) {
        const suburbLine = [orderData.suburb, orderData.postcode].filter(Boolean).join(' ');
        printer.println(suburbLine);
      }
      if (orderData.delivery_notes) {
        printer.println(`Note: ${orderData.delivery_notes}`);
      }
    }
    // Legacy address format (backward compatibility)
    else if (orderData.customerAddress) {
      printer.println(orderData.customerAddress);
      if (orderData.customerSuburb) {
        printer.println(orderData.customerSuburb);
      }
    }
  }
  
  // ========== SEPARATOR ==========
  printer.drawLine();
  
  // ========== ORDER DETAILS ==========
  printer.alignCenter();
  printer.println("Order Details");
  printer.alignLeft();
  
  // Items
  orderData.items.forEach(item => {
    // Format size abbreviation
    let sizeAbbrev = '';
    if (item.size && item.size !== 'n/a') {
      const sizeMap = {
        'small': 'S',
        'regular': 'R',
        'large': 'L'
      };
      sizeAbbrev = ` (${sizeMap[item.size.toLowerCase()] || item.size.toUpperCase()})`;
    }
    
    // Main item with quantity and size
    const itemName = item.quantity > 1 
      ? `${item.quantity}x ${item.name}${sizeAbbrev}` 
      : `${item.name}${sizeAbbrev}`;
    const itemPrice = item.price ? (item.price * (item.quantity || 1)).toFixed(2) : '';
    printer.println(formatItemLine(itemName, itemPrice));
    
    // Toppings (RED)
    if (item.toppings && item.toppings.length > 0) {
      // Enable red color
      printer.append(Buffer.from([0x1B, 0x72, 0x01]));
      
      printer.println(`  Toppings: ${item.toppings.join(', ')}`);
      
      // Disable red color
      printer.append(Buffer.from([0x1B, 0x72, 0x00]));
    }
    
    // Notes (if present)
    if (item.notes) {
      printer.println(`  Note: ${item.notes}`);
    }
    
    // Legacy modifiers support (for backward compatibility)
    if (item.modifiers && item.modifiers.length > 0) {
      // Enable red color
      printer.append(Buffer.from([0x1B, 0x72, 0x01]));
      
      item.modifiers.forEach(modifier => {
        const modifierText = `  ->${modifier.text}`;
        if (modifier.price && modifier.price > 0) {
          printer.println(formatItemLine(modifierText, modifier.price.toFixed(2)));
        } else {
          printer.println(modifierText);
        }
      });
      
      // Disable red color
      printer.append(Buffer.from([0x1B, 0x72, 0x00]));
    }
  });
  
  printer.newLine();
  
  // ========== TOTALS ==========
  printer.alignRight();
  printer.println(`Total $ ${orderData.total.toFixed(2)}`);
  printer.drawLine();
  
  if (orderData.tendered !== undefined) {
    printer.println(`Tendered $ ${orderData.tendered.toFixed(2)}`);
  }
  
  if (orderData.change !== undefined) {
    printer.println(`Change $ ${orderData.change.toFixed(2)}`);
  }
  
  printer.newLine();
  
  // ========== GST ==========
  printer.alignLeft();
  printer.println(`Total includes GST of $${orderData.gst.toFixed(2)}`);
  
  printer.newLine();
  
  // ========== FOOTER MESSAGE ==========
  printer.alignCenter();
  printer.println(orderData.footerMessage || "ENJOY YOUR MEAL!");
  
  // ========== PAYMENT BANNER (RED) ==========
  if (orderData.isPaid) {
    printer.newLine();
    
    // Enable red color
    printer.append(Buffer.from([0x1B, 0x72, 0x01]));
    
    printer.println("##########################################");
    
    const paidText = "  P A I D  ";
    const paidHashCount = Math.floor((42 - paidText.length) / 2);
    printer.println("#".repeat(paidHashCount) + paidText + "#".repeat(paidHashCount));
    
    printer.println("##########################################");
    
    if (orderData.paymentMethod) {
      const paymentText = `${orderData.paymentMethod} = $${orderData.total.toFixed(2)}`;
      printer.println(paymentText);
    }
    
    // Disable red color
    printer.append(Buffer.from([0x1B, 0x72, 0x00]));
  }
  
  printer.newLine();
  printer.newLine();
  printer.newLine();
  
  // End marker
  printer.alignLeft();
  printer.println("O");
}

/**
 * Main function: Prints order receipt to all thermal printers on the network
 * 
 * @param {Object} orderData - Order data object (see structure in header comments)
 * @returns {Promise<Object>} Result object with success status and details
 * 
 * @example
 * const result = await printOrderReceipt({
 *   restaurantName: "PRESTO PASTA & PIZZA",
 *   orderType: "DELIVERY",
 *   // ... other fields
 * });
 * 
 * console.log(result);
 * // {
 * //   success: true,
 * //   printersFound: 2,
 * //   printedTo: ['192.168.1.100', '192.168.1.101'],
 * //   errors: []
 * // }
 */
async function printOrderReceipt(orderData) {
  const result = {
    success: false,
    printersFound: 0,
    printedTo: [],
    errors: []
  };
  
  try {
    // Step 1: Discover printers
    console.log('Discovering thermal printers on network...');
    const printers = await discoverPrinters();
    
    result.printersFound = printers.length;
    
    if (printers.length === 0) {
      result.errors.push('No thermal printers found on network');
      return result;
    }
    
    // Step 2: Print to all discovered printers
    const printPromises = printers.map(async (printerInfo) => {
      try {
        console.log(`Printing to ${printerInfo.ip}:${printerInfo.port}...`);
        
        // Create printer instance
        const printer = new ThermalPrinter({
          type: PrinterTypes.EPSON,
          interface: `tcp://${printerInfo.ip}:${printerInfo.port}`,
          characterSet: 'PC437_USA',
          removeSpecialCharacters: false,
          lineCharacter: "-",
          options: {
            timeout: 5000
          }
        });
        
        // Create receipt content
        createReceipt(printer, orderData);
        
        // Execute print with timeout
        await Promise.race([
          printer.execute(),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Print timeout after 10s')), 10000)
          )
        ]);
        
        console.log(`✓ Successfully printed to ${printerInfo.ip}`);
        result.printedTo.push(printerInfo.ip);
        
      } catch (error) {
        console.error(`✗ Failed to print to ${printerInfo.ip}:`, error.message);
        result.errors.push({
          printer: printerInfo.ip,
          error: error.message
        });
      }
    });
    
    // Wait for all print jobs to complete
    await Promise.all(printPromises);
    
    // Set success if at least one printer succeeded
    result.success = result.printedTo.length > 0;
    
    console.log(`\nPrint Summary:`);
    console.log(`- Printers found: ${result.printersFound}`);
    console.log(`- Successfully printed: ${result.printedTo.length}`);
    console.log(`- Failed: ${result.errors.length}`);
    
    return result;
    
  } catch (error) {
    console.error('Error in printOrderReceipt:', error);
    result.errors.push({
      general: error.message
    });
    return result;
  }
}

// Export the main function
module.exports = {
  printOrderReceipt,
  discoverPrinters // Also export discovery function if needed separately
};
