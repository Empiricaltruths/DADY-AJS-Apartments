const express = require('express');
const router = express.Router();
const { isAuthenticated, hasRole } = require('../middleware/auth');
const Reminder = require('../models/Reminder');
const Tenant = require('../models/Tenant');

router.get('/', isAuthenticated, async (req, res) => {
    try {
        let reminders;

        if (req.session.user.role === 'tenant') {
            const tenant = await Tenant.findByUserId(req.session.user.id);
            reminders = await Reminder.getByTenant(tenant.TenantID);
        } else {
            reminders = await Reminder.getAll();
        }

        res.render('reminders/index', { reminders });
    } catch (error) {
        console.error('Error loading reminders:', error);
        req.session.error = 'Error loading reminders';
        res.redirect('/dashboard');
    }
});

router.post('/generate', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const generated = await Reminder.generateCurrent(req.session.user.id);
        req.session.success = `Reminder generation completed. ${generated} reminder(s) updated.`;
        res.redirect('/reminders');
    } catch (error) {
        console.error('Error generating reminders:', error);
        req.session.error = 'Error generating reminders';
        res.redirect('/reminders');
    }
});

module.exports = router;
