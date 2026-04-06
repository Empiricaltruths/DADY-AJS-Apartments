const express = require('express');
const router = express.Router();
const { isAuthenticated, hasRole } = require('../middleware/auth');
const UtilityBill = require('../models/UtilityBill');
const Tenant = require('../models/Tenant');

// List utility bills
router.get('/', isAuthenticated, async (req, res) => {
    try {
        await UtilityBill.ensureSchema();

        let bills = [];
        if (req.session.user.role === 'tenant') {
            const tenant = await Tenant.findByUserId(req.session.user.id);
            if (!tenant) {
                req.session.error = 'Tenant profile not found';
                return res.redirect('/dashboard');
            }
            bills = await UtilityBill.getByTenant(tenant.TenantID);
        } else {
            bills = await UtilityBill.getAll();
        }

        res.render('utilities/index', { bills });
    } catch (error) {
        console.error('Error loading utility bills:', error);
        req.session.error = 'Error loading utility bills';
        res.redirect('/dashboard');
    }
});

// Create utility bill page (landlord/caretaker)
router.get('/new', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const tenants = await Tenant.getAll();
        res.render('utilities/new', { tenants, error: null });
    } catch (error) {
        console.error('Error loading utility bill form:', error);
        req.session.error = 'Error loading utility bill form';
        res.redirect('/utilities');
    }
});

// Create utility bill
router.post('/new', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const {
            tenantId,
            billingMonth,
            electricityAmount,
            waterAmount,
            garbageAmount,
            internetAmount,
            dueDate,
            currency
        } = req.body;

        if (!tenantId || !billingMonth) {
            const tenants = await Tenant.getAll();
            return res.render('utilities/new', {
                tenants,
                error: 'Tenant and billing month are required'
            });
        }

        const billId = await UtilityBill.create({
            tenantId,
            billingMonth: `${billingMonth}-01`,
            electricityAmount,
            waterAmount,
            garbageAmount,
            internetAmount,
            dueDate,
            currency: currency || 'GHS'
        });

        await UtilityBill.notifyTenant(billId);

        req.session.success = 'Utility bill created and tenant notified successfully';
        res.redirect('/utilities');
    } catch (error) {
        console.error('Error creating utility bill:', error);
        const tenants = await Tenant.getAll();
        res.render('utilities/new', {
            tenants,
            error: 'Error creating utility bill'
        });
    }
});

// Mark utility bill as paid
router.post('/:id/pay', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        await UtilityBill.markAsPaid(req.params.id);
        req.session.success = 'Utility bill marked as paid';
        res.redirect('/utilities');
    } catch (error) {
        console.error('Error updating utility bill status:', error);
        req.session.error = 'Error updating utility bill status';
        res.redirect('/utilities');
    }
});

module.exports = router;
