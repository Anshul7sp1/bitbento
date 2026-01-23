# Menu Parser - Complete Documentation

## Overview
The `parse-menu.js` script extracts comprehensive food information from `menu_dump.html` and generates a structured JSON file with all menu details.

## Usage
```bash
node parse-menu.js
```

## Output
- **File**: `resources/parsed_menu.json`
- **Format**: Structured JSON with complete menu data

## Extraction Results

### Summary Statistics
- **Total Categories**: 15
- **Total Items**: 84
- **Items with Size Options**: 46 (124 total size variations)
- **Items with Customization Options**: 6 (28 total option choices)

### Categories Extracted
1. **Pickup Deals** (2 items)
2. **Entrees** (4 items)
3. **Breads** (2 items)
4. **Childrens** (3 items)
5. **Pastas** (10 items)
6. **Seafood** (2 items)
7. **Mains** (7 items)
8. **Pizzas** (21 items)
9. **Gourmet Pizzas** (7 items)
10. **Salad** (5 items)
11. **Risottos** (3 items)
12. **Drinks** (4 items)
13. **Desserts** (6 items)
14. **Beer** (4 items)
15. **Pre Mix Cans** (4 items)

## Data Structure

Each menu item includes:

### Basic Information
- `id`: Unique identifier
- `name`: Item name
- `category`: Category name
- `plu`: Product lookup code
- `description`: Item description
- `type`: "single" or "group" (has size options)

### Pricing
- `prices[]`: Array of base prices
  - `type`: "base"
  - `amount`: Price in AUD
  - `currency`: "AUD"

### Size Options
- `sizeOptions[]`: Available sizes (for pizzas, pastas, etc.)
  - `name`: Size name (e.g., "SML", "LRG", "FAM", "GLU")
  - `plu`: Product code for this size
  - `price`: Price for this size
  - `ref`: Reference ID
  - `id`: HTML element ID
  - `value`: Value code

### Customization Options
- `options[]`: Radio button choices (e.g., drink flavors, sauce options)
  - `groupName`: Option group name
  - `type`: "radio"
  - `choices[]`: Available choices
    - `name`: Choice name
    - `ref`: Reference ID
    - `value`: Value code
    - `additionalPrice`: Extra cost (if any)
    - `isDefault`: Whether this is the default choice
    - `id`: HTML element ID

### Additional Fields
- `customizations[]`: Toppings, extras, condiments (currently empty - can be extended)
- `allergenInfo[]`: Allergen information (currently empty - can be extended)
- `upsellItems[]`: Suggested add-ons (currently empty - can be extended)

## Examples

### Pizza with Multiple Sizes
```json
{
  "name": "GARLIC AND CHEESE",
  "description": "garlic base, cheese",
  "sizeOptions": [
    { "name": "SML", "price": 12 },
    { "name": "LRG", "price": 18 },
    { "name": "FAM", "price": 20 },
    { "name": "GLU", "price": 25 }
  ]
}
```

### Drink with Flavor Options
```json
{
  "name": "1.25L Soft Drink",
  "prices": [{ "amount": 5 }],
  "options": [{
    "groupName": "1.25L",
    "choices": [
      { "name": "Lemonade", "isDefault": true },
      { "name": "Pepsi Max" },
      { "name": "Sunkist" },
      { "name": "Solo" },
      { "name": "Diet Coke" },
      { "name": "Coke Zero" },
      { "name": "Coke" }
    ]
  }]
}
```

### Entree with Sauce Options
```json
{
  "name": "Calamari Rings",
  "prices": [{ "amount": 1.5 }],
  "options": [{
    "groupName": "Calamari Rings Option",
    "choices": [
      { "name": "No Sauce", "additionalPrice": 0 },
      { "name": "With Tartare Sauce", "additionalPrice": 1.5 }
    ]
  }]
}
```

## Features Extracted

✅ **Complete Item Details**
- Item names, descriptions, IDs, PLU codes
- Categories and classifications

✅ **Comprehensive Pricing**
- Base prices for simple items
- Multiple size options with individual pricing
- Additional charges for customizations

✅ **Size Variations**
- Small, Large, Family sizes for pizzas
- Gluten-free options
- Main/Entree portions for pastas and risottos

✅ **Customization Options**
- Drink flavor selections (7 flavors per drink)
- Sauce options (with/without, additional charges)
- Radio button selections

✅ **Metadata**
- HTML element IDs for integration
- Reference codes for ordering systems
- Default selections marked

## Integration with BitBento

This parsed menu data can be used to:
1. **Populate VAPI knowledge base** - Feed menu items to voice AI
2. **Validate orders** - Check item names, sizes, and prices
3. **Display menu** - Show available items in the dashboard
4. **Price calculation** - Compute order totals accurately
5. **Order processing** - Map voice orders to actual menu items

## Notes

- The parser uses regex-based extraction (no external dependencies)
- HTML entities are properly decoded
- All prices are in Australian Dollars (AUD)
- Some fields (allergenInfo, upsellItems) are prepared for future enhancement
- The parser handles both simple items and complex items with multiple options
