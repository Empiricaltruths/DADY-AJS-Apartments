const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const path = require('path');
const http = require('http');
const https = require('https');
const os = require('os');
const fs = require('fs');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
require('dotenv').config();
const db = require('./database/db');

// Initialize app
const app = express();
const PORT = process.env.PORT || 3002;
const HOST = process.env.HOST || '0.0.0.0';
const isProduction = process.env.NODE_ENV === 'production';

if (isProduction && !process.env.SESSION_SECRET) {
    throw new Error('SESSION_SECRET must be set in production');
}

// Import middleware
const { attachUser, hasPolicyAccepted, flashMessages } = require('./middleware/auth');

// Import routes
const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const profileRoutes = require('./routes/profile');
const tenantRoutes = require('./routes/tenants');
const apartmentRoutes = require('./routes/apartments');
const paymentRoutes = require('./routes/payments');
const policyRoutes = require('./routes/policies');
const complaintRoutes = require('./routes/complaints');
const announcementRoutes = require('./routes/announcements');
const parkingRoutes = require('./routes/parking');
const emergenciesRoutes = require('./routes/emergencies');
const messagesRoutes = require('./routes/messages');
const agentRoutes = require('./routes/agent');
const visitorsRoutes = require('./routes/visitors');
const refundsRoutes = require('./routes/refunds');
const remindersRoutes = require('./routes/reminders');
const publicRoutes = require('./routes/public');

function getLocalNetworkUrls(port, protocol = 'http') {
    const urls = [];
    const interfaces = os.networkInterfaces();

    Object.values(interfaces).forEach((entries) => {
        (entries || []).forEach((entry) => {
            if (entry.family === 'IPv4' && !entry.internal) {
                urls.push(`${protocol}://${entry.address}:${port}`);
            }
        });
    });

    return urls;
}

function resolveRouteFile(relativeFile) {
    const fullPath = path.join(__dirname, relativeFile);
    const fullPathWithJs = `${fullPath}.js`;
    if (fs.existsSync(fullPath)) return fullPath;
    if (fs.existsSync(fullPathWithJs)) return fullPathWithJs;
    return null;
}

function mountOptionalRoute(basePath, relativeFile, middlewareList = []) {
    const routeFilePath = resolveRouteFile(relativeFile);
    if (routeFilePath) {
        const router = require(routeFilePath);
        app.use(basePath, ...middlewareList, router);
        console.log(`✅ Mounted optional route: ${basePath}`);
    } else {
        console.log(`ℹ️ Optional route not found, skipped: ${basePath}`);
    }
}

function mountRequiredRoute(basePath, relativeFile, middlewareList = []) {
    const routeFilePath = resolveRouteFile(relativeFile);
    if (!routeFilePath) {
        throw new Error(`Required route missing: ${basePath} (${relativeFile})`);
    }
    const router = require(routeFilePath);
    app.use(basePath, ...middlewareList, router);
    console.log(`✅ Mounted required route: ${basePath}`);
}

// Set view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Security + performance middleware
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());

app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    max: Number(process.env.RATE_LIMIT_MAX || 300),
    standardHeaders: true,
    legacyHeaders: false
}));

// Body parser + static
app.use(bodyParser.urlencoded({ extended: true, limit: '1mb' }));
app.use(bodyParser.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Session
app.use(session({
    name: process.env.SESSION_NAME || 'dady.sid',
    secret: process.env.SESSION_SECRET || 'dady_ajs_secret_key_2026',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: isProduction,
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000
    }
}));

app.use(flashMessages);
app.use(attachUser);

// Public informational routes
app.use('/', publicRoutes);

// Core routes
app.use('/', authRoutes);

// Restrict agent scope to notifications + vacancies only
app.use((req, res, next) => {
    const user = req.session && req.session.user;
    if (!user || user.role !== 'agent') {
        return next();
    }

    const allowedPrefixes = [
        '/agent/notifications',
        '/vacancies',
        '/available-vacancy',
        '/available-vacancies'
    ];

    const allowedExact = ['/', '/logout', '/health'];
    const pathToCheck = req.path || '/';

    const isAllowed = allowedExact.includes(pathToCheck)
        || allowedPrefixes.some((prefix) => pathToCheck.startsWith(prefix));

    if (isAllowed) {
        return next();
    }

    req.session.error = 'Agents can only access vacancy listings and notifications.';
    return res.redirect('/vacancies/browse');
});

app.use('/dashboard', hasPolicyAccepted, dashboardRoutes);
app.use('/profile', hasPolicyAccepted, profileRoutes);
app.use('/tenants', hasPolicyAccepted, tenantRoutes);
app.use('/apartments', hasPolicyAccepted, apartmentRoutes);
app.use('/payments', hasPolicyAccepted, paymentRoutes);
app.use('/policies', policyRoutes);
app.use('/complaints', hasPolicyAccepted, complaintRoutes);
app.use('/announcements', hasPolicyAccepted, announcementRoutes);
app.use('/parking', hasPolicyAccepted, parkingRoutes);
app.use('/emergencies', hasPolicyAccepted, emergenciesRoutes);
app.use('/messages', hasPolicyAccepted, messagesRoutes);
app.use('/agent', hasPolicyAccepted, agentRoutes);
app.use('/visitors', hasPolicyAccepted, visitorsRoutes);
app.use('/refunds', hasPolicyAccepted, refundsRoutes);
app.use('/reminders', hasPolicyAccepted, remindersRoutes);

// Required SRS routes
mountRequiredRoute('/receipts', './routes/receipts', [hasPolicyAccepted]);
mountRequiredRoute('/vacancies', './routes/vacancies', [hasPolicyAccepted]);

// Optional modules
mountOptionalRoute('/utilities', './routes/utilities', [hasPolicyAccepted]);

// Backward-compatible aliases
app.get('/available-vacancy', hasPolicyAccepted, (req, res) => {
    res.redirect('/vacancies/browse');
});
app.get('/available-vacancies', hasPolicyAccepted, (req, res) => {
    res.redirect('/vacancies/browse');
});
app.get(/^\/available[\s_-]?vacanc(?:y|ies)\/?$/i, hasPolicyAccepted, (req, res) => {
    res.redirect('/vacancies/browse');
});

app.get('/policy-acceptance', (req, res) => {
    res.redirect('/policies/accept');
});

app.get('/requirements-status', (req, res) => {
    res.json({
        functional: {
            tenantRegistration: true,
            apartmentDescriptionView: true,
            vacancyManagement: true,
            paymentRecording: true,
            digitalReceiptGeneration: true,
            tenantPolicyAgreement: true,
            parkingRequestManagement: true,
            visitorRegistration: true,
            refundRequest: true,
            rentReminderGeneration: true,
            renewalAlerts: true,
            reminderStatusTracking: true,
            agentNotification: true,
            tenantRecordManagement: true
        },
        nonFunctional: {
            performance: 'compression + rate-limit + /health',
            security: 'helmet + session + rate-limit',
            availability: '/health endpoint',
            usability: 'web UI + simple navigation',
            scalability: 'modular routes',
            compatibility: 'modern browsers'
        }
    });
});

// Home route
app.get('/', (req, res) => {
    if (req.session && req.session.user) {
        return req.session.user.role === 'agent'
            ? res.redirect('/vacancies/browse')
            : res.redirect('/dashboard');
    }
    res.redirect('/login');
});

// Health
app.get('/health', async (req, res) => {
    try {
        await db.query('SELECT 1');
        res.json({
            status: 'OK',
            server: 'running',
            database: 'connected',
            timestamp: new Date().toISOString(),
            uptimeSeconds: Math.floor(process.uptime())
        });
    } catch (error) {
        console.error('Health check failed:', error.message);
        res.status(503).json({
            status: 'ERROR',
            server: 'running',
            database: 'disconnected',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// 404
app.use((req, res) => {
    res.status(404).render('error', {
        message: 'Page not found',
        user: req.session?.user || null
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).render('error', {
        message: 'Internal server error',
        user: req.session?.user || null
    });
});

const useHttps = String(process.env.USE_HTTPS || '').toLowerCase() === 'true';
const sslKeyPath = process.env.SSL_KEY_PATH || path.join(__dirname, 'certs', 'localhost-key.pem');
const sslCertPath = process.env.SSL_CERT_PATH || path.join(__dirname, 'certs', 'localhost.pem');

let protocol = 'http';
let server = http.createServer(app);

if (useHttps) {
    if (fs.existsSync(sslKeyPath) && fs.existsSync(sslCertPath)) {
        const sslOptions = {
            key: fs.readFileSync(sslKeyPath),
            cert: fs.readFileSync(sslCertPath)
        };
        server = https.createServer(sslOptions, app);
        protocol = 'https';
    } else {
        console.warn('⚠️ USE_HTTPS=true but certificate files were not found. Falling back to HTTP.');
        console.warn(`   Expected key: ${sslKeyPath}`);
        console.warn(`   Expected cert: ${sslCertPath}`);
    }
}

server.keepAliveTimeout = Number(process.env.SERVER_KEEP_ALIVE_TIMEOUT_MS || 65000);
server.headersTimeout = Number(process.env.SERVER_HEADERS_TIMEOUT_MS || 66000);

const gracefulShutdown = async (signal) => {
    console.log(`\n${signal} received. Closing server...`);
    server.close(async () => {
        try {
            await db.end();
            console.log('✅ Database pool closed');
        } catch (error) {
            console.error('⚠️ Error while closing DB pool:', error.message);
        }
        process.exit(0);
    });
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => console.error('Unhandled Promise Rejection:', reason));
process.on('uncaughtException', (error) => console.error('Uncaught Exception:', error));

server.listen(PORT, HOST, () => {
    const networkUrls = getLocalNetworkUrls(PORT, protocol);

    console.log('==========================================');
    console.log('🏢 DADY AJS Apartment Management System');
    console.log('==========================================');
    console.log('✅ Server running on:');
    console.log(`   Local:   ${protocol}://localhost:${PORT}`);
    if (networkUrls.length > 0) {
        networkUrls.forEach((url) => console.log(`   Network: ${url}`));
    } else {
        console.log('   Network: No LAN IPv4 detected');
    }
    console.log('==========================================');
    console.log('💡 Access from phone/stakeholders using Network address');
    console.log('==========================================');
});

module.exports = app;