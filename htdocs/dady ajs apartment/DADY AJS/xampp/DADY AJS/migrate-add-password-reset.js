const db = require('./database/db');

async function migrate() {
    try {
        console.log('🔄 Running migration: Add password reset fields...');
        
        // Check if PasswordResetToken column exists
        const [columns] = await db.query(`
            SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_NAME = 'users' AND COLUMN_NAME = 'PasswordResetToken'
        `);
        
        if (columns.length === 0) {
            console.log('Adding PasswordResetToken column...');
            await db.query(`
                ALTER TABLE users 
                ADD COLUMN PasswordResetToken VARCHAR(255) NULL,
                ADD COLUMN PasswordResetExpires DATETIME NULL
            `);
            console.log('✅ Password reset fields added');
        } else {
            console.log('ℹ️  Password reset fields already exist');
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
