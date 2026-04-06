const express = require('express');
const router = express.Router();
const { isAuthenticated, hasRole } = require('../middleware/auth');
const Refund = require('../models/Refund');
const Tenant = require('../models/Tenant');

router.get('/', isAuthenticated, async (req, res) => {
    try {
        let refunds;

        if (req.session.user.role === 'tenant') {
            const tenant = await Tenant.findByUserId(req.session.user.id);
            refunds = await Refund.getByTenant(tenant.TenantID);
        } else {
            refunds = await Refund.getAll();
        }

        res.render('refunds/index', { refunds });
    } catch (error) {
        console.error('Error loading refunds:', error);
        req.session.error = 'Error loading refunds';
        res.redirect('/dashboard');
    }
});

router.get('/request', isAuthenticated, hasRole('tenant'), (req, res) => {
    res.render('refunds/request', { error: null });
});

router.post('/request', isAuthenticated, hasRole('tenant'), async (req, res) => {
    try {
        const { refundType, amount, reason } = req.body;
        const tenant = await Tenant.findByUserId(req.session.user.id);

        if (!refundType || !amount || Number(amount) <= 0 || !reason) {
            return res.render('refunds/request', { error: 'Please complete all fields with valid values' });
        }

        await Refund.create({
            tenantId: tenant.TenantID,
            refundType,
            amount,
            reason
        });

        req.session.success = 'Refund request submitted successfully';
        res.redirect('/refunds');
    } catch (error) {
        console.error('Error creating refund request:', error);
        res.render('refunds/request', { error: 'Error submitting refund request' });
    }
});

router.post('/:id/review', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const { status, reviewNote } = req.body;

        if (!['Approved', 'Rejected'].includes(status)) {
            req.session.error = 'Invalid refund decision';
            return res.redirect('/refunds');
        }

        await Refund.review(req.params.id, req.session.user.id, status, reviewNote);
        req.session.success = `Refund request ${status.toLowerCase()} successfully`;
        res.redirect('/refunds');
    } catch (error) {
        console.error('Error reviewing refund request:', error);
        req.session.error = 'Error reviewing refund request';
        res.redirect('/refunds');
    }
});

module.exports = router;
