const express = require('express');
const router = express.Router();
const { isAuthenticated, hasRole } = require('../middleware/auth');
const Payment = require('../models/Payment');
const Tenant = require('../models/Tenant');
const Receipt = require('../models/Receipt');
const Apartment = require('../models/Apartment');

const DEFAULT_EMONEY_NUMBER = process.env.EMONEY_PAYTO_NUMBER || '0557106478';

// Get all payments
router.get('/', isAuthenticated, hasRole('tenant', 'landlord', 'caretaker'), async (req, res) => {
    try {
        await Payment.ensureSchema();
        let payments;
        
        if (req.session.user.role === 'tenant') {
            // Get tenant's own payments
            const tenant = await Tenant.findByUserId(req.session.user.id);
            payments = await Payment.findByTenant(tenant.TenantID);
        } else {
            // Get all payments for landlord/caretaker
            payments = await Payment.getAll();
        }
        
        res.render('payments/index', { payments });
    } catch (error) {
        console.error('Error fetching payments:', error);
        req.session.error = 'Error loading payments';
        res.redirect('/dashboard');
    }
});

// Make payment page (tenant only)
router.get('/make', isAuthenticated, hasRole('tenant'), async (req, res) => {
    try {
        await Payment.ensureSchema();
        const tenant = await Tenant.findByUserId(req.session.user.id);
        const preferredPaymentType = req.query.paymentType === 'Utility' ? 'Utility' : '';
        let annualRentCoverage = { isCovered: false, paidUntil: null };
        if (tenant && tenant.ApartmentID) {
            annualRentCoverage = await Apartment.isAnnualRentCovered(tenant.ApartmentID);
        }

        res.render('payments/make', {
            tenant,
            error: null,
            eMoneyPayTo: DEFAULT_EMONEY_NUMBER,
            preferredPaymentType,
            annualRentCoverage
        });
    } catch (error) {
        console.error('Error loading payment page:', error);
        req.session.error = 'Error loading page';
        res.redirect('/payments');
    }
});

// Submit payment
router.post('/make', isAuthenticated, hasRole('tenant'), async (req, res) => {
    try {
        await Payment.ensureSchema();
        const {
            amount,
            paymentType,
            paymentMethod,
            eMoneyProvider,
            referenceNumber,
            notes,
            utilityBillingMonth,
            payerPhone
        } = req.body;
        const tenant = await Tenant.findByUserId(req.session.user.id);

        const allowedPaymentMethods = ['Cash', 'Bank Transfer', 'Card', 'MTN Mobile Money', 'Telecel Cash', 'Electronic Money'];
        if (!allowedPaymentMethods.includes(paymentMethod)) {
            return res.render('payments/make', { tenant, error: 'Invalid payment method selected', eMoneyPayTo: DEFAULT_EMONEY_NUMBER, preferredPaymentType: paymentType || '' });
        }

        if (!amount || Number(amount) <= 0) {
            return res.render('payments/make', { tenant, error: 'Please enter a valid payment amount', eMoneyPayTo: DEFAULT_EMONEY_NUMBER, preferredPaymentType: paymentType || '' });
        }

        let normalizedMethod = paymentMethod;
        const isElectronicMoneyMethod = ['Electronic Money', 'MTN Mobile Money', 'Telecel Cash'].includes(paymentMethod);

        if (paymentMethod === 'Electronic Money') {
            if (!['MTN Mobile Money', 'Telecel Cash'].includes(eMoneyProvider)) {
                return res.render('payments/make', { tenant, error: 'Please choose an electronic money provider', eMoneyPayTo: DEFAULT_EMONEY_NUMBER, preferredPaymentType: paymentType || '' });
            }
            normalizedMethod = eMoneyProvider;

            if (!referenceNumber || !String(referenceNumber).trim()) {
                return res.render('payments/make', { tenant, error: 'Transaction reference is required for electronic money payments', eMoneyPayTo: DEFAULT_EMONEY_NUMBER, preferredPaymentType: paymentType || '' });
            }
        }

        if (isElectronicMoneyMethod) {
            if (!referenceNumber || !String(referenceNumber).trim()) {
                return res.render('payments/make', { tenant, error: 'Transaction reference is required for electronic money payments', eMoneyPayTo: DEFAULT_EMONEY_NUMBER, preferredPaymentType: paymentType || '' });
            }
        }

        if (payerPhone && !/^\+?[0-9\-\s]{7,20}$/.test(String(payerPhone).trim())) {
            return res.render('payments/make', { tenant, error: 'Please provide a valid payer phone number', eMoneyPayTo: DEFAULT_EMONEY_NUMBER, preferredPaymentType: paymentType || '' });
        }

        let billingMonth = null;
        if (paymentType === 'Utility') {
            if (!utilityBillingMonth || !/^\d{4}-\d{2}$/.test(utilityBillingMonth)) {
                return res.render('payments/make', { tenant, error: 'Please select the utility billing month', eMoneyPayTo: DEFAULT_EMONEY_NUMBER, preferredPaymentType: paymentType || '' });
            }
            billingMonth = `${utilityBillingMonth}-01`;
        }

        let dueDate = null;
        if (paymentType === 'Utility' && billingMonth) {
            const [year, month] = utilityBillingMonth.split('-');
            dueDate = `${year}-${month}-05`;
        }

        if (paymentType === 'Annual Rent') {
            if (!tenant || !tenant.ApartmentID) {
                return res.render('payments/make', {
                    tenant,
                    error: 'Annual rent payment requires an assigned apartment',
                    eMoneyPayTo: DEFAULT_EMONEY_NUMBER,
                    preferredPaymentType: paymentType || '',
                    annualRentCoverage: { isCovered: false, paidUntil: null }
                });
            }

            const coverage = await Apartment.isAnnualRentCovered(tenant.ApartmentID);
            if (coverage.isCovered) {
                const paidUntil = new Date(coverage.paidUntil).toLocaleDateString('en-GB');
                return res.render('payments/make', {
                    tenant,
                    error: `This apartment is already paid up to ${paidUntil}. New tenant should not pay annual rent again now.`,
                    eMoneyPayTo: DEFAULT_EMONEY_NUMBER,
                    preferredPaymentType: paymentType || '',
                    annualRentCoverage: coverage
                });
            }
        }
        
        await Payment.create({
            tenantId: tenant.TenantID,
            agentId: null,
            amount,
            payerPhone: payerPhone || tenant.PhoneNumber || null,
            paymentType,
            paymentMethod: normalizedMethod,
            referenceNumber,
            notes
            ,billingMonth,
            dueDate
        });
        
        req.session.success = 'Payment submitted successfully. Awaiting approval.';
        res.redirect('/payments');
    } catch (error) {
        console.error('Error submitting payment:', error);
        const tenant = await Tenant.findByUserId(req.session.user.id);
        let annualRentCoverage = { isCovered: false, paidUntil: null };
        if (tenant && tenant.ApartmentID) {
            annualRentCoverage = await Apartment.isAnnualRentCovered(tenant.ApartmentID);
        }

        res.render('payments/make', {
            tenant,
            error: 'Error submitting payment',
            eMoneyPayTo: DEFAULT_EMONEY_NUMBER,
            preferredPaymentType: req.body.paymentType || '',
            annualRentCoverage
        });
    }
});

// Approve payment
router.post('/approve/:id', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        await Payment.approve(req.params.id, req.session.user.id);
        
        // Get payment details to update tenant status if it's annual rent
        const [payment] = await require('../database/db').query(
            'SELECT * FROM payments WHERE PaymentID = ?',
            [req.params.id]
        );
        
        if (payment[0].PaymentType === 'Annual Rent') {
            await Tenant.updateRentStatus(payment[0].TenantID, 'Paid');

            const [tenantRows] = await require('../database/db').query(
                'SELECT ApartmentID FROM tenants WHERE TenantID = ?',
                [payment[0].TenantID]
            );

            if (tenantRows.length > 0 && tenantRows[0].ApartmentID) {
                const paidUntilDate = new Date();
                paidUntilDate.setFullYear(paidUntilDate.getFullYear() + 1);
                const yyyy = paidUntilDate.getFullYear();
                const mm = String(paidUntilDate.getMonth() + 1).padStart(2, '0');
                const dd = String(paidUntilDate.getDate()).padStart(2, '0');
                const paidUntil = `${yyyy}-${mm}-${dd}`;
                await Apartment.markAnnualRentPaid(tenantRows[0].ApartmentID, paidUntil);
            }
        }

        await Receipt.issueForPayment(req.params.id, req.session.user.id);
        
        req.session.success = 'Payment approved successfully';
        res.redirect('/payments');
    } catch (error) {
        console.error('Error approving payment:', error);
        req.session.error = 'Error approving payment';
        res.redirect('/payments');
    }
});

// Reject payment
router.post('/reject/:id', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const { notes } = req.body;
        await Payment.reject(req.params.id, req.session.user.id, notes);
        req.session.success = 'Payment rejected';
        res.redirect('/payments');
    } catch (error) {
        console.error('Error rejecting payment:', error);
        req.session.error = 'Error rejecting payment';
        res.redirect('/payments');
    }
});

// Get pending payments
router.get('/pending', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        await Payment.ensureSchema();
        const payments = await Payment.getPending();
        res.render('payments/pending', { payments });
    } catch (error) {
        console.error('Error fetching pending payments:', error);
        req.session.error = 'Error loading pending payments';
        res.redirect('/payments');
    }
});

// Send payment reminder
router.post('/:id/reminder', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const paymentId = req.params.id;
        const result = await Payment.sendReminder(paymentId);
        
        if (result.success) {
            res.json({ 
                success: true, 
                message: `Reminder sent to ${result.tenantName} for payment of ${result.currency} ${result.amount}` 
            });
        } else {
            res.status(404).json({ 
                success: false, 
                message: 'Payment not found' 
            });
        }
    } catch (error) {
        console.error('Error sending reminder:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error sending reminder' 
        });
    }
});

module.exports = router;
