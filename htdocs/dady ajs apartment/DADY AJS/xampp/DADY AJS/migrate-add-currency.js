const db = require('./database/db');

async function migrate() {
    try {
        console.log('🔄 Running migration: Add multi-currency support...');
        
        // Check if Currency column exists in apartments
        const [aptCurrency] = await db.query(`
            SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_NAME = 'apartments' AND COLUMN_NAME = 'Currency'
        `);
        
        if (aptCurrency.length === 0) {
            console.log('Adding Currency column to apartments...');
            await db.query(`
                ALTER TABLE apartments 
                ADD COLUMN Currency ENUM('USD', 'GHS') DEFAULT 'USD'
            `);
            console.log('✅ Currency column added to apartments');
        } else {
            console.log('ℹ️  Currency column already exists in apartments');
        }

        // Check if Currency column exists in payments
        const [paymentCurrency] = await db.query(`
            SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_NAME = 'payments' AND COLUMN_NAME = 'Currency'
        `);
        
        if (paymentCurrency.length === 0) {
            console.log('Adding Currency column to payments...');
            await db.query(`
                ALTER TABLE payments 
                ADD COLUMN Currency ENUM('USD', 'GHS') DEFAULT 'USD'
            `);
            console.log('✅ Currency column added to payments');
        } else {
            console.log('ℹ️  Currency column already exists in payments');
        }

        // Check if Currency column exists in utility_bills  
        const [billCurrency] = await db.query(`
            SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_NAME = 'utility_bills' AND COLUMN_NAME = 'Currency'
        `);
        
        if (billCurrency.length === 0) {
            console.log('Adding Currency column to utility_bills...');
            await db.query(`
                ALTER TABLE utility_bills 
                ADD COLUMN Currency ENUM('USD', 'GHS') DEFAULT 'USD'
            `);
            console.log('✅ Currency column added to utility_bills');
        } else {
            console.log('ℹ️  Currency column already exists in utility_bills');
        }

        console.log('✅ Migration completed successfully');
        await db.end();
        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        process.exit(1);
    }
}

migrate();
