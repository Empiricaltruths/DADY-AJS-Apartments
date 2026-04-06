const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const session = require('express-session');
const request = require('supertest');
const bcrypt = require('bcryptjs');

process.env.AUTH_RATE_LIMIT_MAX = '1000';

const User = require('../models/User');
const Tenant = require('../models/Tenant');
const authRoutes = require('../routes/auth');

function buildApp() {
    const app = express();

    app.use(express.urlencoded({ extended: true }));
    app.use(express.json());
    app.use(session({
        secret: 'test-secret',
        resave: false,
        saveUninitialized: false
    }));

    app.use((req, res, next) => {
        res.render = (view, data = {}) => res.status(200).json({ view, ...data });
        next();
    });

    app.use(authRoutes);

    return app;
}

const originalMethods = {
    findByEmail: User.findByEmail,
    create: User.create,
    verifyResetToken: User.verifyResetToken,
    updatePassword: User.updatePassword,
    clearResetToken: User.clearResetToken,
    createResetToken: User.createResetToken,
    tenantCreate: Tenant.create
};

function restoreModelMethods() {
    User.findByEmail = originalMethods.findByEmail;
    User.create = originalMethods.create;
    User.verifyResetToken = originalMethods.verifyResetToken;
    User.updatePassword = originalMethods.updatePassword;
    User.clearResetToken = originalMethods.clearResetToken;
    User.createResetToken = originalMethods.createResetToken;
    Tenant.create = originalMethods.tenantCreate;
}

test.afterEach(() => {
    restoreModelMethods();
});

test('POST /login returns validation error when missing credentials', async () => {
    const app = buildApp();

    const response = await request(app)
        .post('/login')
        .type('form')
        .send({ email: '', password: '' });

    assert.equal(response.status, 200);
    assert.equal(response.body.view, 'login');
    assert.equal(response.body.error, 'Email and password are required');
});

test('POST /login authenticates valid user and redirects to dashboard', async () => {
    const app = buildApp();
    const passwordHash = await bcrypt.hash('Password123', 10);

    User.findByEmail = async () => ({
        UserID: 10,
        Name: 'Test User',
        Email: 'test@example.com',
        Role: 'tenant',
        Password: passwordHash
    });

    const response = await request(app)
        .post('/login')
        .type('form')
        .send({ email: 'TEST@EXAMPLE.COM ', password: 'Password123' });

    assert.equal(response.status, 302);
    assert.equal(response.headers.location, '/dashboard');
});

test('POST /register creates tenant account and redirects to login', async () => {
    const app = buildApp();
    let createdUserData;
    let createdTenantData;

    User.findByEmail = async () => null;
    User.create = async (data) => {
        createdUserData = data;
        return 99;
    };
    Tenant.create = async (data) => {
        createdTenantData = data;
        return 120;
    };

    const response = await request(app)
        .post('/register')
        .type('form')
        .send({
            name: 'Jane Tenant',
            email: 'JANE@EXAMPLE.COM ',
            password: 'StrongPass123',
            confirmPassword: 'StrongPass123',
            phoneNumber: '1234567890',
            role: 'tenant',
            idNumber: 'ID-2001'
        });

    assert.equal(response.status, 302);
    assert.equal(response.headers.location, '/login');
    assert.equal(createdUserData.email, 'jane@example.com');
    assert.equal(createdUserData.role, 'tenant');
    assert.ok(createdUserData.password.startsWith('$2'));
    assert.equal(createdTenantData.userId, 99);
    assert.equal(createdTenantData.idNumber, 'ID-2001');
});

test('POST /reset-password rejects weak password and stays on reset page', async () => {
    const app = buildApp();

    const response = await request(app)
        .post('/reset-password')
        .type('form')
        .send({
            email: 'tenant@example.com',
            token: 'token-1',
            password: 'short',
            confirmPassword: 'short'
        });

    assert.equal(response.status, 200);
    assert.equal(response.body.view, 'reset-password');
    assert.equal(response.body.error, 'Password must be at least 8 characters long');
});

test('POST /reset-password updates password when token is valid', async () => {
    const app = buildApp();
    let updatedPassword;
    let clearedUserId;

    User.verifyResetToken = async () => ({ UserID: 45 });
    User.updatePassword = async (userId, passwordHash) => {
        updatedPassword = { userId, passwordHash };
        return true;
    };
    User.clearResetToken = async (userId) => {
        clearedUserId = userId;
        return true;
    };

    const response = await request(app)
        .post('/reset-password')
        .type('form')
        .send({
            email: 'tenant@example.com',
            token: 'valid-token',
            password: 'NewStrongPass123',
            confirmPassword: 'NewStrongPass123'
        });

    assert.equal(response.status, 200);
    assert.equal(response.body.view, 'login');
    assert.equal(response.body.success, 'Password reset successful! Please login with your new password.');
    assert.equal(updatedPassword.userId, 45);
    assert.ok(updatedPassword.passwordHash.startsWith('$2'));
    assert.equal(clearedUserId, 45);
});
