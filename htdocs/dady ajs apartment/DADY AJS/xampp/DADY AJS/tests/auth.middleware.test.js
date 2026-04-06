const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const {
    isAuthenticated,
    requireAuth,
    requireRole,
    hasPolicyAccepted
} = require('../middleware/auth');

function createReqRes(overrides = {}) {
    const req = {
        session: {},
        originalUrl: '/dashboard',
        ...overrides
    };

    const res = {
        redirectedTo: null,
        statusCode: null,
        rendered: null,
        redirect(url) {
            this.redirectedTo = url;
            return this;
        },
        status(code) {
            this.statusCode = code;
            return this;
        },
        render(view, data) {
            this.rendered = { view, data };
            return this;
        }
    };

    return { req, res };
}

function mockTenantModel(mockExports) {
    const tenantPath = path.resolve(__dirname, '../models/Tenant.js');
    require.cache[tenantPath] = {
        id: tenantPath,
        filename: tenantPath,
        loaded: true,
        exports: mockExports
    };
}

test('isAuthenticated allows request with session user', () => {
    const { req, res } = createReqRes({ session: { user: { id: 1 } } });
    let nextCalled = false;

    isAuthenticated(req, res, () => {
        nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(res.redirectedTo, null);
});

test('isAuthenticated redirects to login when no user', () => {
    const { req, res } = createReqRes();

    isAuthenticated(req, res, () => {});

    assert.equal(res.redirectedTo, '/login');
});

test('requireAuth adds req.user and calls next', () => {
    const user = { id: 2, name: 'John', email: 'john@example.com', role: 'tenant' };
    const { req, res } = createReqRes({ session: { user } });
    let nextCalled = false;

    requireAuth(req, res, () => {
        nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.deepEqual(req.user, {
        userId: 2,
        id: 2,
        name: 'John',
        email: 'john@example.com',
        role: 'tenant'
    });
});

test('requireRole blocks unauthorized role', () => {
    const { req, res } = createReqRes({ session: { user: { role: 'tenant' } } });
    const middleware = requireRole(['landlord']);
    let nextCalled = false;

    middleware(req, res, () => {
        nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 403);
    assert.equal(res.rendered.view, 'error');
});

test('hasPolicyAccepted redirects tenant to policy page when latest policy not accepted', async () => {
    mockTenantModel({
        findByUserId: async () => ({ TenantID: 10 }),
        hasAcceptedLatestPolicy: async () => false
    });

    const { req, res } = createReqRes({
        session: { user: { id: 12, role: 'tenant' } },
        originalUrl: '/payments'
    });

    await hasPolicyAccepted(req, res, () => {});

    assert.equal(req.session.returnTo, '/payments');
    assert.equal(res.redirectedTo, '/policy-acceptance');
});

test('hasPolicyAccepted allows tenant with accepted policy', async () => {
    mockTenantModel({
        findByUserId: async () => ({ TenantID: 10 }),
        hasAcceptedLatestPolicy: async () => true
    });

    const { req, res } = createReqRes({ session: { user: { id: 12, role: 'tenant' } } });
    let nextCalled = false;

    await hasPolicyAccepted(req, res, () => {
        nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(res.redirectedTo, null);
});

test('hasPolicyAccepted handles model errors safely', async () => {
    mockTenantModel({
        findByUserId: async () => {
            throw new Error('DB unavailable');
        },
        hasAcceptedLatestPolicy: async () => true
    });

    const { req, res } = createReqRes({ session: { user: { id: 12, role: 'tenant' } } });

    await hasPolicyAccepted(req, res, () => {});

    assert.equal(res.redirectedTo, '/dashboard');
    assert.equal(typeof req.session.error, 'string');
});
