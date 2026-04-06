const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Tenant = require('../models/Tenant');
const { isAuthenticated } = require('../middleware/auth');

// View current user's profile
router.get('/', isAuthenticated, async (req, res) => {
    try {
        const userId = req.session.user.id;
        const user = await User.findById(userId);
        
        if (!user) {
            req.session.error = 'User not found';
            return res.redirect('/dashboard');
        }

        let profileData = {
            user: user,
            tenant: null
        };

        // If user is a tenant, get tenant details
        if (user.Role === 'tenant') {
            const tenant = await Tenant.findByUserId(userId);
            profileData.tenant = tenant;
        }

        res.render('profile', profileData);
    } catch (error) {
        console.error('Error loading profile:', error);
        req.session.error = 'Error loading profile';
        res.redirect('/dashboard');
    }
});

module.exports = router;
