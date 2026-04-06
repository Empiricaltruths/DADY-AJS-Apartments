// Middleware to check if user is authenticated
function isAuthenticated(req, res, next) {
    if (req.session && req.session.user) {
        return next();
    }
    res.redirect('/login');
}

function toRequestUser(sessionUser) {
    return {
        userId: sessionUser.id,
        id: sessionUser.id,
        name: sessionUser.name,
        email: sessionUser.email,
        role: sessionUser.role
    };
}

// Middleware to require authentication (alternative name for consistency)
function requireAuth(req, res, next) {
    if (req.session && req.session.user) {
        // Set up req.user for compatibility with agent routes
        req.user = toRequestUser(req.session.user);
        return next();
    }
    req.flash = req.flash || function(type, msg) { 
        req.session[type] = msg; 
    };
    req.flash('error', 'Please login first');
    res.redirect('/login');
}

// Middleware to check specific role(s)
function requireRole(roles) {
    if (!Array.isArray(roles)) {
        roles = [roles];
    }
    
    return (req, res, next) => {
        if (req.session && req.session.user && roles.includes(req.session.user.role)) {
            // Set up req.user for compatibility
            req.user = toRequestUser(req.session.user);
            return next();
        }
        res.status(403).render('error', { 
            message: 'Access denied. You do not have permission to access this page.',
            user: req.session.user 
        });
    };
}

// Original hasRole function for backward compatibility
function hasRole(...roles) {
    return (req, res, next) => {
        if (req.session && req.session.user && roles.includes(req.session.user.role)) {
            return next();
        }
        res.status(403).render('error', { 
            message: 'Access denied. You do not have permission to access this page.',
            user: req.session.user 
        });
    };
}

// Middleware to check if tenant accepted policy
async function hasPolicyAccepted(req, res, next) {
    try {
        if (req.session && req.session.user && req.session.user.role === 'tenant') {
            const Tenant = require('../models/Tenant');
            const tenant = await Tenant.findByUserId(req.session.user.id);

            if (!tenant) {
                return res.redirect('/login');
            }

            const hasAccepted = await Tenant.hasAcceptedLatestPolicy(tenant.TenantID);

            if (!hasAccepted) {
                req.session.returnTo = req.originalUrl;
                req.session.error = 'Please accept the house policy before making payments or using tenant services.';
                return res.redirect('/policy-acceptance');
            }
        }
        next();
    } catch (error) {
        console.error('Policy acceptance middleware error:', error.message);
        req.session.error = 'We could not verify policy status. Please try again.';
        return res.redirect('/dashboard');
    }
}

// Simple flash implementation
function flashMessages(req, res, next) {
    req.flash = function(type, message) {
        req.session.flash = req.session.flash || {};
        req.session.flash[type] = message;
    };
    
    res.locals.success = req.session.flash?.success || null;
    res.locals.error = req.session.flash?.error || null;
    res.locals.flash = req.session.flash || {};
    
    // Only keep one-time flash messages
    if (req.session.flash) {
        delete req.session.flash;
    }
    
    next();
}

// Middleware to attach user to all views
function attachUser(req, res, next) {
    res.locals.user = req.session.user || null;
    res.locals.success = res.locals.success || req.session.success || null;
    res.locals.error = res.locals.error || req.session.error || null;
    
    // Clear flash messages
    delete req.session.success;
    delete req.session.error;
    
    next();
}

module.exports = {
    isAuthenticated,
    requireAuth,
    requireRole,
    hasRole,
    hasPolicyAccepted,
    flashMessages,
    attachUser
};
