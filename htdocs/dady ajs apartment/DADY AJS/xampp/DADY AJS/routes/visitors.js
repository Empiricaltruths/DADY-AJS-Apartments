const express = require('express');
const router = express.Router();
const { isAuthenticated, hasRole } = require('../middleware/auth');
const Visitor = require('../models/Visitor');
const Tenant = require('../models/Tenant');

router.get('/', isAuthenticated, async (req, res) => {
    try {
        let visitors;

        if (req.session.user.role === 'tenant') {
            const tenant = await Tenant.findByUserId(req.session.user.id);
            visitors = await Visitor.getByTenant(tenant.TenantID);
        } else {
            visitors = await Visitor.getAll();
        }

        res.render('visitors/index', { visitors });
    } catch (error) {
        console.error('Error loading visitors:', error);
        req.session.error = 'Error loading visitors';
        res.redirect('/dashboard');
    }
});

router.get('/register', isAuthenticated, hasRole('tenant'), async (req, res) => {
    res.render('visitors/register', { error: null });
});

router.post('/register', isAuthenticated, hasRole('tenant'), async (req, res) => {
    try {
        const { visitorName, phoneNumber, visitDate, roomNumber, notes } = req.body;
        const tenant = await Tenant.findByUserId(req.session.user.id);

        if (!visitorName || !phoneNumber || !visitDate) {
            return res.render('visitors/register', {
                error: 'Visitor name, phone number and visit date are required'
            });
        }

        await Visitor.create({
            tenantId: tenant.TenantID,
            visitorName,
            phoneNumber,
            visitDate,
            roomNumber,
            notes
        });

        req.session.success = 'Visitor registered successfully';
        res.redirect('/visitors');
    } catch (error) {
        console.error('Error registering visitor:', error);
        res.render('visitors/register', { error: 'Error registering visitor' });
    }
});

router.post('/:id/verify', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        await Visitor.verify(req.params.id, req.session.user.id, 'Verified');
        req.session.success = 'Visitor verified successfully';
        res.redirect('/visitors');
    } catch (error) {
        console.error('Error verifying visitor:', error);
        req.session.error = 'Error verifying visitor';
        res.redirect('/visitors');
    }
});

module.exports = router;
