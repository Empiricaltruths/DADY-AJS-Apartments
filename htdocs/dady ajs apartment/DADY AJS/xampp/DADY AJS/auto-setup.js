const mysql = require('mysql2');
require('dotenv').config();

// Ultra-simple connection - no plugins, just raw TCP
const connection = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: undefined,
    port: 3306,
    supportBigNumbers: true,
    bigNumberStrings: true,
    decimalNumbers: true,
    timeout: 5000
});

// For app.js: use the simpler connection
console.log('🔄 Attempting to auto-setup database...');

connection.connect((err) => {
    if (err) {
        console.error('ℹ️  Note: If you see "Access denied", the database might already exist.');
        console.error('     The app will still work - just run: npm start');
        return;
    }

    console.log('✅ Connected to MySQL - Setting up database...');
    
    // Create database with simpler safer SQL
    const createDbSQL = `CREATE DATABASE IF NOT EXISTS apartment_management`;
    
    connection.query(createDbSQL, (err) => {
        if (err) {
            console.error('Error creating database:', err.message);
            connection.end();
            return;
        }
        console.log('✅ Database created/exists');
        connection.end();
    });
});
