const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const Tenant = require('../models/Tenant');

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: Number(process.env.AUTH_RATE_LIMIT_MAX || 20),
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Too many authentication attempts. Please try again in a few minutes.'
});

function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
}

const ADMIN_EMAIL = normalizeEmail(process.env.ADMIN_EMAIL || 'kumahyawemmanuel@gmail.com');

function isStrongPassword(password) {
    return typeof password === 'string' && password.length >= 8;
}

function regenerateSession(req) {
    return new Promise((resolve, reject) => {
        req.session.regenerate((err) => {
            if (err) return reject(err);
            resolve();
        });
    });
}

// Login page
router.get('/login', (req, res) => {
    if (req.session && req.session.user) {
        return req.session.user.role === 'agent'
            ? res.redirect('/vacancies/browse')
            : res.redirect('/dashboard');
    }
    res.render('login', { error: null, success: null });
});

// Login handler
router.post('/login', authLimiter, async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        const password = String(req.body.password || '');

        if (!email || !password) {
            return res.render('login', { error: 'Email and password are required', success: null });
        }
        
        // Find user
        const user = await User.findByEmail(email);
        
        if (!user) {
            return res.render('login', { error: 'Invalid email or password', success: null });
        }
        
        // Verify password
        const isMatch = await bcrypt.compare(password, user.Password);
        
        if (!isMatch) {
            return res.render('login', { error: 'Invalid email or password', success: null });
        }

        await regenerateSession(req);

        // Create session
        req.session.user = {
            id: user.UserID,
            name: user.Name,
            email: user.Email,
            role: user.Role
        };
        
        res.redirect(user.Role === 'agent' ? '/vacancies/browse' : '/dashboard');
    } catch (error) {
        console.error('Login error:', error);
        res.render('login', { error: 'An error occurred. Please try again.', success: null });
    }
});

// Register page
router.get('/register', (req, res) => {
    res.render('register', { error: null });
});

// Register handler
router.post('/register', authLimiter, async (req, res) => {
    try {
        const { name, password, confirmPassword, phoneNumber, role, idNumber } = req.body;
        const email = normalizeEmail(req.body.email);
        const isAdminEmail = email === ADMIN_EMAIL;
        const accountRole = isAdminEmail ? 'landlord' : role;
        
        // Validate role is allowed
        if (!isAdminEmail && !['tenant', 'agent'].includes(role)) {
            return res.render('register', { error: 'Invalid role selected' });
        }

        if (!name || !String(name).trim() || !email) {
            return res.render('register', { error: 'Name and email are required' });
        }
        
        // Validate passwords match
        if (password !== confirmPassword) {
            return res.render('register', { error: 'Passwords do not match' });
        }

        if (!isStrongPassword(password)) {
            return res.render('register', { error: 'Password must be at least 8 characters long' });
        }

        if (accountRole === 'tenant' && (!idNumber || !String(idNumber).trim())) {
            return res.render('register', { error: 'ID Number is required for tenant registration' });
        }
        
        // Check if user exists
        const existingUser = await User.findByEmail(email);
        if (existingUser) {
            return res.render('register', { error: 'Email already registered' });
        }
        
        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Create user
        const userId = await User.create({
            name,
            email,
            password: hashedPassword,
            role: accountRole,
            phoneNumber
        });
        
        // Create tenant record only for tenant accounts
        if (accountRole === 'tenant') {
            await Tenant.create({
                userId: userId,
                apartmentId: null,
                idNumber: idNumber || null,
                moveInDate: new Date()
            });
        }
        
        // For agent accounts, they can start immediately
        // Agent-specific data will be created on their first login/profile setup
        
        const successMsg = accountRole === 'agent'
            ? 'Agent registration successful! Please login to start bringing in tenants.'
            : accountRole === 'landlord'
                ? 'Admin registration successful! Please login to manage apartments and tenants.'
                : 'Tenant registration successful! Next: view apartment description, then login and accept terms & conditions.';
        
        req.session.success = successMsg;
        res.redirect('/login');
    } catch (error) {
        console.error('Registration error:', error);
        res.render('register', { error: 'An error occurred. Please try again.' });
    }
});

// Logout
router.get('/logout', (req, res) => {
    req.session.destroy(() => {
        res.clearCookie('connect.sid');
        res.redirect('/login');
    });
});

// Forgot password page
router.get('/forgot-password', (req, res) => {
    res.render('forgot-password', { error: null, message: null });
});

// Forgot password handler
router.post('/forgot-password', authLimiter, async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.render('forgot-password', { 
                error: 'Please enter your email address',
                message: null 
            });
        }

        // Create reset token
        const resetData = await User.createResetToken(email);

        if (!resetData) {
            // Don't reveal if email exists for security
            return res.render('forgot-password', { 
                error: null,
                message: 'If an account with that email exists, you will receive a password reset link shortly.'
            });
        }

        const { token } = resetData;
        const resetLink = `${process.env.APP_URL || 'http://localhost:3000'}/reset-password?email=${encodeURIComponent(email)}&token=${token}`;

        // For now, display the reset link in console (since email is not configured)
        console.log('📧 Password Reset Link:', resetLink);
        console.log(`💡 Send this link to ${email}:`);
        console.log(resetLink);

        // In production, send email with resetLink
        // You would integrate with nodemailer or AWS SES here

        res.render('forgot-password', { 
            error: null,
            message: 'If an account with that email exists, you will receive a password reset link. Check the server console for the reset link (development mode). In production, an email will be sent.'
        });
    } catch (error) {
        console.error('Forgot password error:', error);
        res.render('forgot-password', { 
            error: 'An error occurred. Please try again.',
            message: null 
        });
    }
});

// Reset password page
router.get('/reset-password', async (req, res) => {
    try {
        const { email, token } = req.query;

        if (!email || !token) {
            return res.render('reset-password', { 
                error: 'Invalid reset link',
                email: null,
                token: null
            });
        }

        // Verify token
        const user = await User.verifyResetToken(email, token);

        if (!user) {
            return res.render('reset-password', { 
                error: 'Invalid or expired reset link',
                email: null,
                token: null
            });
        }

        res.render('reset-password', { 
            error: null,
            email,
            token
        });
    } catch (error) {
        console.error('Reset password page error:', error);
        res.render('reset-password', { 
            error: 'An error occurred. Please try again.',
            email: null,
            token: null
        });
    }
});

// Reset password handler
router.post('/reset-password', authLimiter, async (req, res) => {
    try {
        const { email, token, password, confirmPassword } = req.body;

        if (!email || !token || !password || !confirmPassword) {
            return res.render('reset-password', { 
                error: 'Please fill all fields',
                email,
                token
            });
        }

        if (password !== confirmPassword) {
            return res.render('reset-password', { 
                error: 'Passwords do not match',
                email,
                token
            });
        }

        if (!isStrongPassword(password)) {
            return res.render('reset-password', { 
                error: 'Password must be at least 8 characters long',
                email,
                token
            });
        }

        // Verify token
        const user = await User.verifyResetToken(email, token);

        if (!user) {
            return res.render('reset-password', { 
                error: 'Invalid or expired reset link',
                email: null,
                token: null
            });
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Update password and clear reset token
        await User.updatePassword(user.UserID, hashedPassword);
        await User.clearResetToken(user.UserID);

        res.render('login', { 
            error: null,
            success: 'Password reset successful! Please login with your new password.'
        });
    } catch (error) {
        console.error('Reset password error:', error);
        res.render('reset-password', { 
            error: 'An error occurred. Please try again.',
            email: req.body.email,
            token: req.body.token
        });
    }
});

module.exports = router;
