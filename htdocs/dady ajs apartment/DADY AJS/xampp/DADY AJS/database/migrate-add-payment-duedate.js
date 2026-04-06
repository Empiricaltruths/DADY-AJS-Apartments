// Migration: Add DueDate to Payments table
require('dotenv').config();
const pool = require('./db');

async function migrate() {
    const connection = await pool.getConnection();
    
    try {
        console.log('Starting migration: Add DueDate to Payments table...');
        
        // Check if column already exists
        const [columns] = await connection.query(`
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
              AND TABLE_NAME = 'payments' 
              AND COLUMN_NAME = 'DueDate'
        `);
        
        if (columns.length > 0) {
            console.log('⚠️  DueDate column already exists, skipping...');
            return;
        }
        
        // Add DueDate column
        await connection.query(`
            ALTER TABLE payments 
            ADD COLUMN DueDate DATE NULL AFTER PaymentDate,
            ADD INDEX idx_due_date (DueDate)
        `);
        console.log('✓ DueDate column added to payments table');
        
        // Set default due dates for existing pending payments (30 days from payment date)
        await connection.query(`
            UPDATE payments 
            SET DueDate = DATE_ADD(PaymentDate, INTERVAL 30 DAY)
            WHERE Status = 'Pending' AND DueDate IS NULL
        `);
        console.log('✓ Default due dates set for existing pending payments');
        
        console.log('\n✅ Migration completed successfully!');
        
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        throw error;
    } finally {
        connection.release();
    }
}

// Run migration
migrate()
    .then(() => {
        console.log('\nMigration script completed.');
        process.exit(0);
    })
    .catch((error) => {
        console.error('Migration script failed:', error);
        process.exit(1);
    });
