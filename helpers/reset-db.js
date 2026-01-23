#!/usr/bin/env node

/**
 * Database Reset Script
 * Deletes all orders from the database
 */

const Database = require('better-sqlite3');
const path = require('path');
const readline = require('readline');

const DB_PATH = path.join(__dirname, 'data', 'orders.db');

// Create readline interface for user confirmation
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function resetDatabase() {
  try {
    console.log('🗄️  Opening database...');
    const db = new Database(DB_PATH);
    
    // Get current order count
    const countStmt = db.prepare('SELECT COUNT(*) as count FROM orders');
    const { count } = countStmt.get();
    
    console.log(`📊 Current orders in database: ${count}`);
    
    if (count === 0) {
      console.log('✅ Database is already empty!');
      db.close();
      process.exit(0);
    }
    
    // Ask for confirmation
    rl.question(`\n⚠️  Are you sure you want to delete all ${count} orders? (yes/no): `, (answer) => {
      if (answer.toLowerCase() === 'yes' || answer.toLowerCase() === 'y') {
        console.log('\n🗑️  Deleting all orders...');
        
        // Delete all orders
        const deleteStmt = db.prepare('DELETE FROM orders');
        const result = deleteStmt.run();
        
        console.log(`✅ Successfully deleted ${result.changes} orders`);
        console.log('🎉 Database reset complete!');
        
        // Verify
        const newCount = countStmt.get().count;
        console.log(`📊 Orders remaining: ${newCount}`);
        
      } else {
        console.log('❌ Database reset cancelled');
      }
      
      db.close();
      rl.close();
      process.exit(0);
    });
    
  } catch (error) {
    console.error('❌ Error resetting database:', error.message);
    rl.close();
    process.exit(1);
  }
}

// Check if --force flag is provided (skip confirmation)
const forceReset = process.argv.includes('--force') || process.argv.includes('-f');

if (forceReset) {
  console.log('⚡ Force reset mode - skipping confirmation');
  try {
    const db = new Database(DB_PATH);
    const countStmt = db.prepare('SELECT COUNT(*) as count FROM orders');
    const { count } = countStmt.get();
    
    console.log(`📊 Current orders: ${count}`);
    
    if (count > 0) {
      const deleteStmt = db.prepare('DELETE FROM orders');
      const result = deleteStmt.run();
      console.log(`✅ Deleted ${result.changes} orders`);
    } else {
      console.log('✅ Database already empty');
    }
    
    db.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
} else {
  resetDatabase();
}
