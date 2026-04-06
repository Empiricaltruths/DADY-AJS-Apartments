const express = require('express');
const router = express.Router();
const { isAuthenticated, hasRole } = require('../middleware/auth');
const Complaint = require('../models/Complaint');
const Tenant = require('../models/Tenant');

// Get all complaints
router.get('/', isAuthenticated, async (req, res) => {
    try {
        let complaints;
        
        if (req.session.user.role === 'tenant') {
            const tenant = await Tenant.findByUserId(req.session.user.id);
            complaints = await Complaint.findByTenant(tenant.TenantID);
        } else {
            complaints = await Complaint.getAll();
        }
        
        res.render('complaints/index', { complaints });
    } catch (error) {
        console.error('Error fetching complaints:', error);
        req.session.error = 'Error loading complaints';
        res.redirect('/dashboard');
    }
});

// Submit complaint page
router.get('/submit', isAuthenticated, hasRole('tenant'), async (req, res) => {
    res.render('complaints/submit', { error: null });
});

// Submit complaint handler
router.post('/submit', isAuthenticated, hasRole('tenant'), async (req, res) => {
    try {
        const { category, description, priority } = req.body;
        const tenant = await Tenant.findByUserId(req.session.user.id);
        
        await Complaint.create({
            tenantId: tenant.TenantID,
            category,
            description,
            priority
        });
        
        req.session.success = 'Complaint submitted successfully';
        res.redirect('/complaints');
    } catch (error) {
        console.error('Error submitting complaint:', error);
        res.render('complaints/submit', { error: 'Error submitting complaint' });
    }
});

// View complaint details
router.get('/:id', isAuthenticated, async (req, res) => {
    try {
        const complaint = await Complaint.findById(req.params.id);
        
        if (!complaint) {
            req.session.error = 'Complaint not found';
            return res.redirect('/complaints');
        }
        
        res.render('complaints/view', { complaint });
    } catch (error) {
        console.error('Error loading complaint:', error);
        req.session.error = 'Error loading complaint';
        res.redirect('/complaints');
    }
});

// Update complaint status
router.post('/:id/update', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const { status, response } = req.body;
        
        await Complaint.updateStatus(
            req.params.id,
            status,
            req.session.user.id,
            response
        );
        
        req.session.success = 'Complaint updated successfully';
        res.redirect('/complaints/' + req.params.id);
    } catch (error) {
        console.error('Error updating complaint:', error);
        req.session.error = 'Error updating complaint';
        res.redirect('/complaints');
    }
});

// Get pending complaints
router.get('/status/pending', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const complaints = await Complaint.getPending();
        res.render('complaints/pending', { complaints });
    } catch (error) {
        console.error('Error fetching pending complaints:', error);
        req.session.error = 'Error loading pending complaints';
        res.redirect('/complaints');
    }
});

module.exports = router;
