const mysql = require('mysql2');
require('dotenv').config();

const parseIntOrDefault = (value, fallback) => {
    const parsed = Number.parseInt(value, 10);
    return Number.isNaN(parsed) ? fallback : parsed;
};

const DEFAULT_DB_PORT = 3306; // XAMPP MySQL default
const DB_PORT = parseIntOrDefault(process.env.DB_PORT, DEFAULT_DB_PORT);

const DB_CONFIG_BASE = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'apartment_management',
    port: DB_PORT,
    waitForConnections: true,
    connectionLimit: parseIntOrDefault(process.env.DB_CONNECTION_LIMIT, 10),
    maxIdle: parseIntOrDefault(process.env.DB_MAX_IDLE, 10),
    idleTimeout: parseIntOrDefault(process.env.DB_IDLE_TIMEOUT_MS, 60000),
    queueLimit: parseIntOrDefault(process.env.DB_QUEUE_LIMIT, 0),
    enableKeepAlive: true,
    keepAliveInitialDelay: parseIntOrDefault(process.env.DB_KEEP_ALIVE_INITIAL_DELAY_MS, 10000),
    connectTimeout: parseIntOrDefault(process.env.DB_CONNECT_TIMEOUT_MS, 10000),
    timezone: '+00:00'
};

const RETRY_LIMIT = parseIntOrDefault(process.env.DB_RETRY_LIMIT, 2);
const RETRY_DELAY_MS = parseIntOrDefault(process.env.DB_RETRY_DELAY_MS, 250);
const HEALTHCHECK_INTERVAL_MS = parseIntOrDefault(process.env.DB_HEALTHCHECK_INTERVAL_MS, 120000);

const RETRYABLE_ERROR_CODES = new Set([
    'PROTOCOL_CONNECTION_LOST',
    'PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR',
    'PROTOCOL_ENQUEUE_AFTER_QUIT',
    'ECONNRESET',
    'ECONNREFUSED',
    'ER_SERVER_SHUTDOWN',
    'ETIMEDOUT'
]);

let pool;
let promisePool;
let keepAliveTimer;

function isRetryableError(error) {
    return Boolean(error && RETRYABLE_ERROR_CODES.has(error.code));
}

function registerPoolListeners(currentPool) {
    currentPool.on('error', (error) => {
        console.error('❌ Database pool error:', error.code || error.message);
    });
}

function createPool() {
    pool = mysql.createPool(DB_CONFIG_BASE);
    promisePool = pool.promise();
    registerPoolListeners(pool);
}

async function recreatePool() {
    try {
        if (pool) {
            await pool.end();
        }
    } catch (error) {
        console.error('⚠️ Failed closing old pool during recovery:', error.message);
    }
    createPool();
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function withRetry(operation) {
    let lastError;

    for (let attempt = 0; attempt <= RETRY_LIMIT; attempt += 1) {
        try {
            return await operation();
        } catch (error) {
            lastError = error;

            if (!isRetryableError(error) || attempt === RETRY_LIMIT) {
                break;
            }

            const delay = RETRY_DELAY_MS * (attempt + 1);
            console.warn(`⚠️ Transient DB error (${error.code}). Retrying in ${delay}ms...`);
            await recreatePool();
            await wait(delay);
        }
    }

    throw lastError;
}

async function validateConnection() {
    try {
        await withRetry(() => promisePool.query('SELECT 1'));
        return true;
    } catch (error) {
        const portInfo = `${DB_CONFIG_BASE.host}:${DB_PORT}`;
        if (error.code === 'ECONNREFUSED') {
            console.error(`❌ Cannot connect to MySQL on ${portInfo}. Is MySQL running?`);
        } else {
            console.error(`❌ Database health check failed on ${portInfo}:`, error.code || error.message);
        }
        return false;
    }
}

async function query(sql, params) {
    return withRetry(() => promisePool.query(sql, params));
}

async function execute(sql, params) {
    return withRetry(() => promisePool.execute(sql, params));
}

async function getConnection() {
    return withRetry(() => promisePool.getConnection());
}

async function end() {
    if (keepAliveTimer) {
        clearInterval(keepAliveTimer);
    }
    if (pool) {
        await pool.end();
    }
}

createPool();

validateConnection().then((connected) => {
    if (connected) {
        console.log(`✅ Database connected successfully (${DB_CONFIG_BASE.host}:${DB_PORT})`);
        return;
    }
    console.error(`⚠️ Database connection not available at startup for ${DB_CONFIG_BASE.host}:${DB_PORT}. Auto-retry enabled.`);
});

keepAliveTimer = setInterval(() => {
    validateConnection();
}, HEALTHCHECK_INTERVAL_MS);

if (typeof keepAliveTimer.unref === 'function') {
    keepAliveTimer.unref();
}

module.exports = {
    query,
    execute,
    getConnection,
    validateConnection,
    end,
    pool: () => pool
};
