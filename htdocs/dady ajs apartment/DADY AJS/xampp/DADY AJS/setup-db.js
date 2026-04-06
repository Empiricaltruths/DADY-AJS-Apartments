const mysql = require('mysql2');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const parseIntOrDefault = (value, fallback) => {
    const parsed = Number.parseInt(value, 10);
    return Number.isNaN(parsed) ? fallback : parsed;
};

const configuredPort = parseIntOrDefault(process.env.DB_PORT, 3306);
const fallbackPorts = Array.from(new Set([configuredPort, 3306, 3307]));

function connectWithFallback(index = 0) {
    const port = fallbackPorts[index];

    const connection = mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        port
    });

    connection.connect((err) => {
        if (!err) {
            console.log(`✅ Connected to MySQL on port ${port}`);
            runSchema(connection);
            return;
        }

        if (err.code === 'ECONNREFUSED' && index < fallbackPorts.length - 1) {
            console.warn(`⚠️ MySQL refused on port ${port}, trying port ${fallbackPorts[index + 1]}...`);
            connection.destroy();
            connectWithFallback(index + 1);
            return;
        }

        console.error('❌ Connection Error:', err.message);
        console.error('\n⚠️  Make sure XAMPP MySQL is running (usually port 3306).');
        process.exit(1);
    });

    connection.on('error', (err) => {
        console.error('❌ Database error:', err.message);
        process.exit(1);
    });
}

function runSchema(connection) {
    // Read schema file
    const schemaPath = path.join(__dirname, 'database', 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    // Split schema into individual queries
    const queries = schema
        .split(';')
        .map(q => q.trim())
        .filter(q => q.length > 0);

    let executedQueries = 0;
    let hasError = false;

    // Execute each query
    function executeQuery(index) {
        if (index >= queries.length) {
            if (!hasError) {
                console.log(`✅ Database setup complete! Executed ${executedQueries} queries`);
                console.log('\n📌 Server is ready to start. Run: npm start');
            }
            connection.end();
            process.exit(hasError ? 1 : 0);
            return;
        }

        const query = queries[index];
        
        connection.query(query, (err) => {
            if (err) {
                if (!err.message.includes('already exists')) {
                    console.error(`❌ Query ${index + 1} failed:`, err.message);
                    console.error('Query:', query.substring(0, 100));
                    hasError = true;
                }
            } else {
                executedQueries++;
                if (query.includes('INSERT')) {
                    console.log(`✅ Inserted data`);
                } else if (query.includes('CREATE TABLE')) {
                    console.log(`✅ Created table`);
                } else if (query.includes('CREATE DATABASE')) {
                    console.log(`✅ Created database`);
                }
            }

            executeQuery(index + 1);
        });
    }

    executeQuery(0);
}

connectWithFallback();
