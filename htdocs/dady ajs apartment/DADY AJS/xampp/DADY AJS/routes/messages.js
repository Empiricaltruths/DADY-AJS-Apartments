const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { isAuthenticated } = require('../middleware/auth');

router.get('/contact-admin', isAuthenticated, async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'tenant') {
            return res.status(403).render('error', {
                message: 'Only tenants can send direct messages to admin.',
                user: req.session.user
            });
        }

        res.render('messages/contact-admin', {
            user: req.session.user,
            error: null,
            success: req.query.success || null
        });
    } catch (error) {
        console.error('Error loading contact admin page:', error);
        res.status(500).render('error', {
            message: 'Error loading contact admin page',
            user: req.session.user
        });
    }
});

router.post('/contact-admin', isAuthenticated, async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'tenant') {
            return res.status(403).render('error', {
                message: 'Only tenants can send direct messages to admin.',
                user: req.session.user
            });
        }

        const message = String(req.body.message || '').trim();
        if (!message) {
            return res.status(400).render('messages/contact-admin', {
                user: req.session.user,
                error: 'Message cannot be empty.',
                success: null
            });
        }

        if (message.length > 2000) {
            return res.status(400).render('messages/contact-admin', {
                user: req.session.user,
                error: 'Message is too long. Maximum 2000 characters.',
                success: null
            });
        }

        await db.query(
            'INSERT INTO chat_messages (SenderID, Message) VALUES (?, ?)',
            [req.session.user.id, message]
        );

        const [admins] = await db.query(
            'SELECT UserID FROM users WHERE Role IN ("landlord", "caretaker")'
        );

        for (const admin of admins) {
            await db.query(
                'INSERT INTO notifications (UserID, Title, Message, Type) VALUES (?, ?, ?, ?)',
                [
                    admin.UserID,
                    `Tenant Message: ${req.session.user.name}`,
                    message,
                    'Info'
                ]
            );
        }

        res.redirect('/messages/contact-admin?success=Message sent to admin successfully');
    } catch (error) {
        console.error('Error sending message to admin:', error);
        res.status(500).render('messages/contact-admin', {
            user: req.session.user,
            error: 'Error sending message. Please try again.',
            success: null
        });
    }
});

router.get('/admin-inbox', isAuthenticated, async (req, res) => {
    try {
        if (!req.session.user || (req.session.user.role !== 'landlord' && req.session.user.role !== 'caretaker')) {
            return res.status(403).render('error', {
                message: 'Only landlord/caretaker can view tenant messages.',
                user: req.session.user
            });
        }

        const [messages] = await db.query(
            `SELECT
                cm.MessageID,
                cm.Message,
                cm.SentAt,
                u.Name AS SenderName,
                u.Email AS SenderEmail,
                a.ApartmentNumber
            FROM chat_messages cm
            JOIN users u ON u.UserID = cm.SenderID
            LEFT JOIN tenants t ON t.UserID = u.UserID
            LEFT JOIN apartments a ON a.ApartmentID = t.ApartmentID
            WHERE cm.IsDeleted = FALSE
              AND u.Role = 'tenant'
            ORDER BY cm.SentAt DESC
            LIMIT 100`
        );

        res.render('messages/admin-inbox', {
            user: req.session.user,
            messages
        });
    } catch (error) {
        console.error('Error loading admin inbox:', error);
        res.status(500).render('error', {
            message: 'Error loading admin inbox',
            user: req.session.user
        });
    }
});

module.exports = router;
