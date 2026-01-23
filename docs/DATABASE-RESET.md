# Database Reset Script

## Overview

Simple script to delete all orders from the database. Useful for testing, development, or starting fresh.

## Usage

### Interactive Mode (with confirmation)

```bash
# Using npm script
npm run reset-db

# Or directly
node reset-db.js
```

**Output:**
```
🗄️  Opening database...
📊 Current orders in database: 42

⚠️  Are you sure you want to delete all 42 orders? (yes/no): yes

🗑️  Deleting all orders...
✅ Successfully deleted 42 orders
🎉 Database reset complete!
📊 Orders remaining: 0
```

### Force Mode (no confirmation)

```bash
# Using npm script
npm run reset-db-force

# Or directly
node reset-db.js --force
# or
node reset-db.js -f
```

**Output:**
```
⚡ Force reset mode - skipping confirmation
📊 Current orders: 42
✅ Deleted 42 orders
```

## When to Use

### ✅ Good Use Cases

- **Testing**: Clear database before running tests
- **Development**: Start fresh during development
- **Demo**: Reset before showing the system
- **Troubleshooting**: Clear corrupted data

### ⚠️ Be Careful

- **Production**: Never run this on production data!
- **Backups**: Make sure you have backups if needed
- **Active Orders**: This deletes ALL orders, including active ones

## Safety Features

### Interactive Mode
- Shows current order count
- Requires explicit "yes" confirmation
- Can be cancelled with "no" or Ctrl+C

### Force Mode
- Still shows order count
- Useful for scripts and automation
- Use with caution!

## Examples

### Before Running Tests
```bash
# Clear database and run tests
npm run reset-db-force && node test-unified.js
```

### Daily Cleanup
```bash
# Reset database every morning
npm run reset-db-force
```

### Conditional Reset
```bash
# Only reset if database has orders
node reset-db.js --force
```

## What Gets Deleted

- ✅ All orders (pending, confirmed, fulfilled, etc.)
- ✅ All order data (items, customer info, etc.)
- ❌ Database structure (tables remain intact)
- ❌ Server configuration
- ❌ Log files

## Database Location

Default: `./data/orders.db`

The script automatically finds the database in the `data/` folder.

## Error Handling

### Database Not Found
```
❌ Error resetting database: SQLITE_CANTOPEN: unable to open database file
```
**Solution**: Make sure the database exists. Run the server once to create it.

### Permission Denied
```
❌ Error resetting database: EACCES: permission denied
```
**Solution**: Check file permissions on the `data/` folder.

### Database Locked
```
❌ Error resetting database: SQLITE_BUSY: database is locked
```
**Solution**: Stop the server before resetting the database.

## Integration with Other Scripts

### With Test Script
```bash
# Reset before testing
npm run reset-db-force && npm run test
```

### With Server Restart
```bash
# Reset and restart
npm run reset-db-force && npm start
```

## Alternative Methods

### Manual SQL
```bash
sqlite3 data/orders.db "DELETE FROM orders;"
```

### Delete Database File
```bash
rm data/orders.db
# Server will recreate it on next start
```

## Troubleshooting

### Script Hangs
- Press Ctrl+C to cancel
- Use `--force` flag to skip confirmation

### Orders Not Deleted
- Check if server is running (stop it first)
- Verify database path is correct
- Check file permissions

### Database Recreated
- Normal behavior - server creates tables on startup
- Only data is deleted, not the structure

## Best Practices

1. **Stop Server First**: Always stop the server before resetting
2. **Use Force in Scripts**: Use `--force` for automation
3. **Backup Important Data**: Make backups before resetting production-like data
4. **Test After Reset**: Verify system works after reset

## Quick Reference

```bash
# Interactive reset (asks for confirmation)
npm run reset-db

# Force reset (no confirmation)
npm run reset-db-force

# Direct execution
node reset-db.js
node reset-db.js --force
```

## See Also

- `test-unified.js` - Has built-in database cleanup
- `server/database.js` - Database operations
- `data/orders.db` - SQLite database file
