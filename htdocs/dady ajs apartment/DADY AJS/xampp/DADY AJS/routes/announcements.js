const express = require('express');
const router = express.Router();
const { isAuthenticated, hasRole } = require('../middleware/auth');
const Announcement = require('../models/Announcement');

// Get all announcements
router.get('/', isAuthenticated, async (req, res) => {
    try {
        const announcements = await Announcement.getAll();
        res.render('announcements/index', { announcements });
    } catch (error) {
        console.error('Error fetching announcements:', error);
        req.session.error = 'Error loading announcements';
        res.redirect('/dashboard');
    }
});

// Create announcement page
router.get('/create', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    res.render('announcements/create', { error: null });
});

// Create announcement handler
router.post('/create', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const { title, message, priority } = req.body;
        
        await Announcement.create({
            title,
            message,
            postedBy: req.session.user.id,
            priority
        });
        
        req.session.success = 'Announcement created successfully';
        res.redirect('/announcements');
    } catch (error) {
        console.error('Error creating announcement:', error);
        res.render('announcements/create', { error: 'Error creating announcement' });
    }
});

// View announcement
router.get('/:id', isAuthenticated, async (req, res) => {
    try {
        const announcement = await Announcement.findById(req.params.id);
        
        if (!announcement) {
            req.session.error = 'Announcement not found';
            return res.redirect('/announcements');
        }
        
        res.render('announcements/view', { announcement });
    } catch (error) {
        console.error('Error loading announcement:', error);
        req.session.error = 'Error loading announcement';
        res.redirect('/announcements');
    }
});

// Edit announcement page
router.get('/:id/edit', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const announcement = await Announcement.findById(req.params.id);
        
        if (!announcement) {
            req.session.error = 'Announcement not found';
            return res.redirect('/announcements');
        }
        
        res.render('announcements/edit', { announcement, error: null });
    } catch (error) {
        console.error('Error loading announcement:', error);
        req.session.error = 'Error loading announcement';
        res.redirect('/announcements');
    }
});

// Update announcement handler
router.post('/:id/edit', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const { title, message, priority } = req.body;
        
        await Announcement.update(req.params.id, {
            title,
            message,
            priority
        });
        
        req.session.success = 'Announcement updated successfully';
        res.redirect('/announcements');
    } catch (error) {
        console.error('Error updating announcement:', error);
        const announcement = await Announcement.findById(req.params.id);
        res.render('announcements/edit', { announcement, error: 'Error updating announcement' });
    }
});

// Delete announcement
router.post('/:id/delete', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        await Announcement.delete(req.params.id);
        req.session.success = 'Announcement deleted successfully';
        res.redirect('/announcements');
    } catch (error) {
        console.error('Error deleting announcement:', error);
        req.session.error = 'Error deleting announcement';
        res.redirect('/announcements');
    }
});

module.exports = router;
