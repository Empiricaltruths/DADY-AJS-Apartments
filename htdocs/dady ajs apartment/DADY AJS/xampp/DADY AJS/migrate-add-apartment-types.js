const db = require('./database/db');

async function migrate() {
    try {
        console.log('🔄 Running migration: Add apartment types...');
        
        // Check if ApartmentType column exists
        const [columns] = await db.query(`
            SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_NAME = 'apartments' AND COLUMN_NAME = 'ApartmentType'
        `);
        
        if (columns.length === 0) {
            console.log('Adding ApartmentType column...');
            await db.query(`
                ALTER TABLE apartments 
                ADD COLUMN ApartmentType ENUM('2-Bedrooms', 'Single', 'Chamber and Hall', 'Fully Furnished') 
                DEFAULT '2-Bedrooms'
            `);
            console.log('✅ ApartmentType column added');
        } else {
            console.log('ℹ️  ApartmentType column already exists');
        }

        // Check if IsFurnished column exists
        const [furnishedCol] = await db.query(`
            SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_NAME = 'apartments' AND COLUMN_NAME = 'IsFurnished'
        `);
        
        if (furnishedCol.length === 0) {
            console.log('Adding IsFurnished column...');
            await db.query(`
                ALTER TABLE apartments 
                ADD COLUMN IsFurnished BOOLEAN DEFAULT FALSE
            `);
            console.log('✅ IsFurnished column added');
        } else {
            console.log('ℹ️  IsFurnished column already exists');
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
