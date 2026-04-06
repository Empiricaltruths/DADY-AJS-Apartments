const express = require('express');
const router = express.Router();
const { isAuthenticated, hasRole } = require('../middleware/auth');
const Policy = require('../models/Policy');
const Tenant = require('../models/Tenant');

// View current policy
router.get('/', isAuthenticated, async (req, res) => {
    try {
        const policy = await Policy.getActive();
        const allPolicies = await Policy.getAll();
        res.render('policies/index', { policy, allPolicies });
    } catch (error) {
        console.error('Error loading policy:', error);
        req.session.error = 'Error loading policy';
        res.redirect('/dashboard');
    }
});

// Create new policy page
router.get('/create', isAuthenticated, hasRole('landlord'), async (req, res) => {
    res.render('policies/create', { error: null });
});

// Create policy handler
router.post('/create', isAuthenticated, hasRole('landlord'), async (req, res) => {
    try {
        const { title, description, version } = req.body;
        
        await Policy.create({
            title,
            description,
            version,
            uploadedBy: req.session.user.id
        });
        
        req.session.success = 'Policy created successfully. All tenants must re-accept.';
        res.redirect('/policies');
    } catch (error) {
        console.error('Error creating policy:', error);
        res.render('policies/create', { error: 'Error creating policy' });
    }
});

// Policy acceptance page (for tenants)
router.get('/accept', isAuthenticated, hasRole('tenant'), async (req, res) => {
    try {
        const policy = await Policy.getActive();
        const tenant = await Tenant.findByUserId(req.session.user.id);
        const returnTo = req.session.returnTo || '/dashboard';
        
        if (!policy) {
            req.session.error = 'No active policy found';
            return res.redirect('/dashboard');
        }
        
        res.render('policies/accept', { policy, tenant, returnTo });
    } catch (error) {
        console.error('Error loading policy acceptance:', error);
        req.session.error = 'Error loading policy';
        res.redirect('/dashboard');
    }
});

// Accept policy handler
router.post('/accept', isAuthenticated, hasRole('tenant'), async (req, res) => {
    try {
        const { acceptPolicy } = req.body;

        if (!acceptPolicy) {
            req.session.error = 'You must accept the terms and conditions before continuing';
            return res.redirect('/policies/accept');
        }

        const policy = await Policy.getActive();
        const tenant = await Tenant.findByUserId(req.session.user.id);
        
        if (!policy || !tenant) {
            req.session.error = 'Error accepting policy';
            return res.redirect('/dashboard');
        }
        
        await Tenant.acceptPolicy(tenant.TenantID, policy.PolicyID);
        req.session.success = 'Policy accepted successfully';
        const nextUrl = req.session.returnTo || '/dashboard';
        delete req.session.returnTo;
        res.redirect(nextUrl);
    } catch (error) {
        console.error('Error accepting policy:', error);
        req.session.error = 'Error accepting policy';
        res.redirect('/policies/accept');
    }
});

// View acceptance status (landlord)
router.get('/acceptance-status', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const policy = await Policy.getActive();
        
        if (!policy) {
            req.session.error = 'No active policy found';
            return res.redirect('/policies');
        }
        
        const accepted = await Policy.getTenantAcceptance(policy.PolicyID);
        const unaccepted = await Policy.getUnacceptedTenants(policy.PolicyID);
        
        res.render('policies/acceptance-status', { policy, accepted, unaccepted });
    } catch (error) {
        console.error('Error loading acceptance status:', error);
        req.session.error = 'Error loading acceptance status';
        res.redirect('/policies');
    }
});

module.exports = router;
