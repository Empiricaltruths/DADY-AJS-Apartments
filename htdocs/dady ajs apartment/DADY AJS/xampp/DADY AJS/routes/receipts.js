const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/auth');
const db = require('../database/db');
const Tenant = require('../models/Tenant');
const Receipt = require('../models/Receipt');

router.get('/', isAuthenticated, async (req, res) => {
    try {
        await Receipt.ensureSchema();

        let rows;

        if (req.session.user.role === 'tenant') {
            const tenant = await Tenant.findByUserId(req.session.user.id);
            if (!tenant) {
                req.session.error = 'Tenant profile not found';
                return res.redirect('/dashboard');
            }

            [rows] = await db.query(
                `SELECT p.PaymentID,
                        p.Amount,
                        p.Currency,
                        p.PaymentType,
                        p.PaymentDate,
                        p.PaymentMethod,
                        p.Status,
                        p.ReferenceNumber,
                        COALESCE(r.IssueDate, p.PaymentDate) AS IssueDate,
                        r.ReceiptID
                 FROM payments p
                 LEFT JOIN receipts r ON r.PaymentID = p.PaymentID
                 WHERE p.TenantID = ? AND p.Status = 'Approved'
                 ORDER BY COALESCE(r.IssueDate, p.PaymentDate) DESC`,
                [tenant.TenantID]
            );
        } else {
            [rows] = await db.query(
                `SELECT p.PaymentID,
                        p.Amount,
                        p.Currency,
                        p.PaymentType,
                        p.PaymentDate,
                        p.PaymentMethod,
                        p.Status,
                        p.ReferenceNumber,
                        u.Name AS TenantName,
                        COALESCE(r.IssueDate, p.PaymentDate) AS IssueDate,
                        r.ReceiptID
                 FROM payments p
                 JOIN tenants t ON p.TenantID = t.TenantID
                 JOIN users u ON t.UserID = u.UserID
                 LEFT JOIN receipts r ON r.PaymentID = p.PaymentID
                 WHERE p.Status = 'Approved'
                 ORDER BY COALESCE(r.IssueDate, p.PaymentDate) DESC`
            );
        }

        res.json({
            success: true,
            totalReceipts: rows.length,
            receipts: rows
        });
    } catch (error) {
        console.error('Error loading receipts:', error);
        res.status(500).json({
            success: false,
            message: 'Error loading receipts'
        });
    }
});

module.exports = router;
