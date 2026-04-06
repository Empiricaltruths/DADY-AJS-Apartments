// Agent Routes - Manage prospects, visits, and agent workflow
const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const Prospect = require('../models/Prospect');
const Visit = require('../models/Visit');
const VacancyNotification = require('../models/VacancyNotification');
const Apartment = require('../models/Apartment');
const Tenant = require('../models/Tenant');
const User = require('../models/User');

// All routes require authentication and agent role
router.use(requireAuth);
router.use(requireRole(['agent', 'landlord', 'caretaker']));

// ============ PROSPECTS ROUTES ============

// List all prospects
router.get('/prospects', async (req, res) => {
    try {
        const prospects = req.user.role === 'agent' 
            ? await Prospect.getByAgent(req.user.userId)
            : await Prospect.getAll();
        
        const stats = req.user.role === 'agent'
            ? await Prospect.getStats(req.user.userId)
            : null;
        
        res.render('agent/prospects/index', {
            user: req.user,
            prospects,
            stats,
            success: req.flash('success'),
            error: req.flash('error')
        });
    } catch (error) {
        console.error('Error fetching prospects:', error);
        req.flash('error', 'Error loading prospects');
        res.redirect('/dashboard');
    }
});

// Add prospect form
router.get('/prospects/add', async (req, res) => {
    try {
        res.render('agent/prospects/add', {
            user: req.user,
            error: req.flash('error')
        });
    } catch (error) {
        console.error('Error loading add prospect form:', error);
        req.flash('error', 'Error loading form');
        res.redirect('/agent/prospects');
    }
});

// Create new prospect
router.post('/prospects/add', async (req, res) => {
    try {
        const { firstName, lastName, email, phoneNumber, interestedApartmentType, budget, notes } = req.body;
        
        const prospectData = {
            agentId: req.user.userId,
            firstName,
            lastName,
            email,
            phoneNumber,
            interestedApartmentType,
            budget: budget || null,
            status: 'New',
            notes
        };
        
        await Prospect.create(prospectData);
        
        req.flash('success', 'Prospect added successfully');
        res.redirect('/agent/prospects');
    } catch (error) {
        console.error('Error creating prospect:', error);
        req.flash('error', 'Error adding prospect');
        res.redirect('/agent/prospects/add');
    }
});

// View prospect details
router.get('/prospects/:id', async (req, res) => {
    try {
        const prospect = await Prospect.getById(req.params.id);
        
        if (!prospect) {
            req.flash('error', 'Prospect not found');
            return res.redirect('/agent/prospects');
        }
        
        // Check if agent owns this prospect
        if (req.user.role === 'agent' && prospect.AgentID !== req.user.userId) {
            req.flash('error', 'Access denied');
            return res.redirect('/agent/prospects');
        }
        
        const visits = await Visit.getByProspect(req.params.id);
        
        res.render('agent/prospects/view', {
            user: req.user,
            prospect,
            visits,
            success: req.flash('success'),
            error: req.flash('error')
        });
    } catch (error) {
        console.error('Error fetching prospect:', error);
        req.flash('error', 'Error loading prospect details');
        res.redirect('/agent/prospects');
    }
});

// Edit prospect form
router.get('/prospects/:id/edit', async (req, res) => {
    try {
        const prospect = await Prospect.getById(req.params.id);
        
        if (!prospect) {
            req.flash('error', 'Prospect not found');
            return res.redirect('/agent/prospects');
        }
        
        if (req.user.role === 'agent' && prospect.AgentID !== req.user.userId) {
            req.flash('error', 'Access denied');
            return res.redirect('/agent/prospects');
        }
        
        res.render('agent/prospects/edit', {
            user: req.user,
            prospect,
            error: req.flash('error')
        });
    } catch (error) {
        console.error('Error loading edit form:', error);
        req.flash('error', 'Error loading form');
        res.redirect('/agent/prospects');
    }
});

// Update prospect
router.post('/prospects/:id/edit', async (req, res) => {
    try {
        const { firstName, lastName, email, phoneNumber, interestedApartmentType, budget, status, notes } = req.body;
        
        const prospectData = {
            firstName,
            lastName,
            email,
            phoneNumber,
            interestedApartmentType,
            budget,
            status,
            notes
        };
        
        await Prospect.update(req.params.id, prospectData);
        
        req.flash('success', 'Prospect updated successfully');
        res.redirect(`/agent/prospects/${req.params.id}`);
    } catch (error) {
        console.error('Error updating prospect:', error);
        req.flash('error', 'Error updating prospect');
        res.redirect(`/agent/prospects/${req.params.id}/edit`);
    }
});

// Delete prospect
router.post('/prospects/:id/delete', async (req, res) => {
    try {
        await Prospect.delete(req.params.id);
        req.flash('success', 'Prospect deleted successfully');
        res.redirect('/agent/prospects');
    } catch (error) {
        console.error('Error deleting prospect:', error);
        req.flash('error', 'Error deleting prospect');
        res.redirect('/agent/prospects');
    }
});

// ============ VISITS ROUTES ============

// List all visits
router.get('/visits', async (req, res) => {
    try {
        const visits = await Visit.getByAgent(req.user.userId);
        const upcoming = await Visit.getUpcoming(req.user.userId);
        const stats = await Visit.getStats(req.user.userId);
        
        res.render('agent/visits/index', {
            user: req.user,
            visits,
            upcoming,
            stats,
            success: req.flash('success'),
            error: req.flash('error')
        });
    } catch (error) {
        console.error('Error fetching visits:', error);
        req.flash('error', 'Error loading visits');
        res.redirect('/dashboard');
    }
});

// Schedule visit form
router.get('/visits/schedule', async (req, res) => {
    try {
        const prospects = await Prospect.getByAgent(req.user.userId);
        const apartments = await Apartment.getVacant();
        
        res.render('agent/visits/schedule', {
            user: req.user,
            prospects,
            apartments,
            prospectId: req.query.prospectId || null,
            error: req.flash('error')
        });
    } catch (error) {
        console.error('Error loading schedule form:', error);
        req.flash('error', 'Error loading form');
        res.redirect('/agent/visits');
    }
});

// Create visit
router.post('/visits/schedule', async (req, res) => {
    try {
        const { prospectId, apartmentId, visitDate, duration, agentNotes } = req.body;
        
        const visitData = {
            prospectId,
            apartmentId,
            agentId: req.user.userId,
            visitDate,
            duration: duration || 30,
            status: 'Scheduled',
            agentNotes
        };
        
        await Visit.create(visitData);
        
        req.flash('success', 'Visit scheduled successfully');
        res.redirect('/agent/visits');
    } catch (error) {
        console.error('Error scheduling visit:', error);
        req.flash('error', 'Error scheduling visit');
        res.redirect('/agent/visits/schedule');
    }
});

// View visit details
router.get('/visits/:id', async (req, res) => {
    try {
        const visit = await Visit.getById(req.params.id);
        
        if (!visit) {
            req.flash('error', 'Visit not found');
            return res.redirect('/agent/visits');
        }
        
        if (visit.AgentID !== req.user.userId && req.user.role === 'agent') {
            req.flash('error', 'Access denied');
            return res.redirect('/agent/visits');
        }
        
        res.render('agent/visits/view', {
            user: req.user,
            visit,
            success: req.flash('success'),
            error: req.flash('error')
        });
    } catch (error) {
        console.error('Error fetching visit:', error);
        req.flash('error', 'Error loading visit details');
        res.redirect('/agent/visits');
    }
});

// Update visit status
router.post('/visits/:id/status', async (req, res) => {
    try {
        const { status, prospectFeedback, interestedLevel, agentNotes } = req.body;
        
        const visitData = {
            visitDate: req.body.visitDate,
            duration: req.body.duration,
            status,
            prospectFeedback,
            interestedLevel,
            agentNotes
        };
        
        await Visit.update(req.params.id, visitData);
        
        req.flash('success', 'Visit updated successfully');
        res.redirect(`/agent/visits/${req.params.id}`);
    } catch (error) {
        console.error('Error updating visit:', error);
        req.flash('error', 'Error updating visit');
        res.redirect(`/agent/visits/${req.params.id}`);
    }
});

// Cancel visit
router.post('/visits/:id/cancel', async (req, res) => {
    try {
        const { reason } = req.body;
        await Visit.cancel(req.params.id, reason);
        
        req.flash('success', 'Visit cancelled');
        res.redirect('/agent/visits');
    } catch (error) {
        console.error('Error cancelling visit:', error);
        req.flash('error', 'Error cancelling visit');
        res.redirect('/agent/visits');
    }
});

// ============ VACANCY NOTIFICATIONS ROUTES ============

// List notifications
router.get('/notifications', async (req, res) => {
    try {
        const notifications = await VacancyNotification.getByAgent(req.user.userId);
        const unreadCount = await VacancyNotification.getUnreadCount(req.user.userId);
        
        res.render('agent/notifications', {
            user: req.user,
            notifications,
            unreadCount,
            success: req.flash('success'),
            error: req.flash('error')
        });
    } catch (error) {
        console.error('Error fetching notifications:', error);
        req.flash('error', 'Error loading notifications');
        res.redirect('/dashboard');
    }
});

// Mark notification as read
router.post('/notifications/:id/read', async (req, res) => {
    try {
        await VacancyNotification.markAsRead(req.params.id);
        res.json({ success: true });
    } catch (error) {
        console.error('Error marking notification as read:', error);
        res.status(500).json({ error: 'Error updating notification' });
    }
});

// Mark all notifications as read
router.post('/notifications/read-all', async (req, res) => {
    try {
        await VacancyNotification.markAllAsRead(req.user.userId);
        req.flash('success', 'All notifications marked as read');
        res.redirect('/agent/notifications');
    } catch (error) {
        console.error('Error marking all as read:', error);
        req.flash('error', 'Error updating notifications');
        res.redirect('/agent/notifications');
    }
});

// ============ APPLICATION PROCESS ============

// Application form (convert prospect to tenant)
router.get('/prospects/:id/apply', async (req, res) => {
    try {
        const prospect = await Prospect.getById(req.params.id);
        
        if (!prospect) {
            req.flash('error', 'Prospect not found');
            return res.redirect('/agent/prospects');
        }
        
        if (req.user.role === 'agent' && prospect.AgentID !== req.user.userId) {
            req.flash('error', 'Access denied');
            return res.redirect('/agent/prospects');
        }
        
        const apartments = await Apartment.getVacant();
        
        res.render('agent/application', {
            user: req.user,
            prospect,
            apartments,
            error: req.flash('error')
        });
    } catch (error) {
        console.error('Error loading application form:', error);
        req.flash('error', 'Error loading form');
        res.redirect('/agent/prospects');
    }
});

// Submit application (create tenant and assign apartment)
router.post('/prospects/:id/apply', async (req, res) => {
    try {
        const { apartmentId, moveInDate, leaseStartDate, leaseEndDate, rentAmount } = req.body;
        const prospect = await Prospect.getById(req.params.id);
        
        if (!prospect) {
            req.flash('error', 'Prospect not found');
            return res.redirect('/agent/prospects');
        }
        
        // Create tenant from prospect
        const userData = {
            name: `${prospect.FirstName} ${prospect.LastName}`,
            email: prospect.Email,
            password: 'TempPassword123!', // They'll be prompted to change
            role: 'tenant'
        };
        
        const userId = await User.create(userData);
        
        // Create tenant record
        const tenantData = {
            userId,
            firstName: prospect.FirstName,
            lastName: prospect.LastName,
            email: prospect.Email,
            phoneNumber: prospect.PhoneNumber,
            moveInDate,
            leaseStartDate,
            leaseEndDate,
            rentStatus: 'Pending'
        };
        
        const tenantId = await Tenant.create(tenantData);
        
        // Assign apartment to tenant
        await Tenant.assignApartment(tenantId, apartmentId, moveInDate);
        
        // Update prospect status
        await Prospect.convertToTenant(req.params.id, tenantId);
        
        req.flash('success', 'Application approved! Tenant account created and apartment assigned.');
        res.redirect(`/agent/prospects/${req.params.id}`);
    } catch (error) {
        console.error('Error processing application:', error);
        req.flash('error', 'Error processing application');
        res.redirect(`/agent/prospects/${req.params.id}/apply`);
    }
});

module.exports = router;
