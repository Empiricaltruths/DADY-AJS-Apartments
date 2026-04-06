const db = require('../database/db');

class Payment {
    static schemaEnsured = false;

    static async ensureIndex(indexName, createSql) {
        const [existing] = await db.query(
            `SELECT 1
             FROM INFORMATION_SCHEMA.STATISTICS
             WHERE TABLE_SCHEMA = DATABASE()
               AND TABLE_NAME = 'payments'
               AND INDEX_NAME = ?
             LIMIT 1`,
            [indexName]
        );

        if (existing.length === 0) {
            await db.query(createSql);
        }
    }

    static async ensureSchema() {
        if (Payment.schemaEnsured) {
            return;
        }

        const [billingMonthColumn] = await db.query(`
            SELECT COLUMN_NAME
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'payments'
              AND COLUMN_NAME = 'BillingMonth'
        `);

        if (billingMonthColumn.length === 0) {
            await db.query(`
                ALTER TABLE payments
                ADD COLUMN BillingMonth DATE NULL AFTER PaymentDate,
                ADD INDEX idx_billing_month (BillingMonth)
            `);
        }

        const [dueDateColumn] = await db.query(`
            SELECT COLUMN_NAME
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'payments'
              AND COLUMN_NAME = 'DueDate'
        `);

        if (dueDateColumn.length === 0) {
            await db.query('ALTER TABLE payments ADD COLUMN DueDate DATE NULL AFTER PaymentDate');
        }

        const [agentIdColumn] = await db.query(`
            SELECT COLUMN_NAME
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'payments'
              AND COLUMN_NAME = 'AgentID'
        `);

        if (agentIdColumn.length === 0) {
            await db.query('ALTER TABLE payments ADD COLUMN AgentID INT NULL AFTER TenantID');
        }

        const [payerPhoneColumn] = await db.query(`
            SELECT COLUMN_NAME
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'payments'
              AND COLUMN_NAME = 'PayerPhone'
        `);

        if (payerPhoneColumn.length === 0) {
            await db.query('ALTER TABLE payments ADD COLUMN PayerPhone VARCHAR(20) NULL AFTER Amount');
        }

        await Payment.ensureIndex('idx_payments_status_date', 'CREATE INDEX idx_payments_status_date ON payments (Status, PaymentDate)');
        await Payment.ensureIndex('idx_payments_due_status', 'CREATE INDEX idx_payments_due_status ON payments (Status, DueDate)');
        await Payment.ensureIndex('idx_payments_tenant', 'CREATE INDEX idx_payments_tenant ON payments (TenantID)');

        Payment.schemaEnsured = true;
    }

    // Create new payment
    static async create(paymentData) {
        const {
            tenantId,
            agentId,
            amount,
            payerPhone,
            paymentType,
            paymentMethod,
            referenceNumber,
            notes,
            currency,
            billingMonth,
            dueDate
        } = paymentData;
        await Payment.ensureSchema();
        const [result] = await db.query(
            `INSERT INTO payments
                (TenantID, AgentID, Amount, PayerPhone, PaymentType, PaymentMethod, ReferenceNumber, Notes, Currency, BillingMonth, DueDate)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                tenantId,
                agentId || null,
                amount,
                payerPhone || null,
                paymentType,
                paymentMethod,
                referenceNumber,
                notes,
                currency || 'GHS',
                billingMonth || null,
                dueDate || null
            ]
        );
        return result.insertId;
    }

    // Get all payments
    static async getAll() {
        const [rows] = await db.query(`
            SELECT p.*, t.TenantID, u.Name as TenantName, a.ApartmentNumber, ag.Name as AgentName
            FROM payments p
            JOIN tenants t ON p.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            LEFT JOIN apartments a ON t.ApartmentID = a.ApartmentID
            LEFT JOIN users ag ON p.AgentID = ag.UserID
            ORDER BY p.PaymentDate DESC
        `);
        return rows;
    }

    // Get payments by tenant
    static async findByTenant(tenantId) {
        const [rows] = await db.query(
            'SELECT * FROM payments WHERE TenantID = ? ORDER BY PaymentDate DESC',
            [tenantId]
        );
        return rows;
    }

    // Get pending payments
    static async getPending() {
        const [rows] = await db.query(`
            SELECT p.*, t.TenantID, u.Name as TenantName, a.ApartmentNumber, ag.Name as AgentName
            FROM payments p
            JOIN tenants t ON p.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            LEFT JOIN apartments a ON t.ApartmentID = a.ApartmentID
            LEFT JOIN users ag ON p.AgentID = ag.UserID
            WHERE p.Status = 'Pending'
            ORDER BY p.PaymentDate DESC
        `);
        return rows;
    }

    // Approve payment
    static async approve(paymentId, approvedBy) {
        await db.query(
            'UPDATE payments SET Status = "Approved", ApprovedBy = ? WHERE PaymentID = ?',
            [approvedBy, paymentId]
        );
        return true;
    }

    // Reject payment
    static async reject(paymentId, approvedBy, notes) {
        await db.query(
            'UPDATE payments SET Status = "Rejected", ApprovedBy = ?, Notes = ? WHERE PaymentID = ?',
            [approvedBy, notes, paymentId]
        );
        return true;
    }

    // Get payment statistics
    static async getStats() {
        const [rows] = await db.query(`
            SELECT
                COALESCE(SUM(CASE WHEN Status = 'Approved' THEN Amount END), 0) AS total,
                COALESCE(SUM(CASE WHEN Status = 'Pending' THEN Amount END), 0) AS pending,
                COALESCE(SUM(CASE
                    WHEN Status = 'Approved'
                     AND PaymentDate >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
                     AND PaymentDate < DATE_ADD(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 1 MONTH)
                    THEN Amount
                END), 0) AS monthly
            FROM payments
        `);

        const stats = rows[0] || {};
        
        return {
            total: parseFloat(stats.total) || 0,
            pending: parseFloat(stats.pending) || 0,
            monthly: parseFloat(stats.monthly) || 0
        };
    }

    // Get overdue payments (pending payments with DueDate in the past)
    static async getOverdue() {
        const [rows] = await db.query(`
            SELECT p.*, t.TenantID, u.Name as TenantName, u.Email as TenantEmail, 
                   u.PhoneNumber as TenantPhone, a.ApartmentNumber,
                   DATEDIFF(CURDATE(), p.DueDate) as DaysOverdue
            FROM payments p
            JOIN tenants t ON p.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            LEFT JOIN apartments a ON t.ApartmentID = a.ApartmentID
            WHERE p.Status = 'Pending' 
              AND p.DueDate IS NOT NULL 
              AND p.DueDate < CURDATE()
            ORDER BY p.DueDate ASC
        `);
        return rows;
    }

    // Get upcoming payments (due in next 30 days)
    static async getUpcoming(days = 30) {
        const [rows] = await db.query(`
            SELECT p.*, t.TenantID, u.Name as TenantName, u.Email as TenantEmail,
                   u.PhoneNumber as TenantPhone, a.ApartmentNumber,
                   DATEDIFF(p.DueDate, CURDATE()) as DaysLeft
            FROM payments p
            JOIN tenants t ON p.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            LEFT JOIN apartments a ON t.ApartmentID = a.ApartmentID
            WHERE p.Status = 'Pending' 
              AND p.DueDate IS NOT NULL
              AND p.DueDate >= CURDATE()
              AND p.DueDate <= DATE_ADD(CURDATE(), INTERVAL ? DAY)
            ORDER BY p.DueDate ASC
        `, [days]);
        return rows;
    }

    // Get all due payments (overdue + upcoming)
    static async getAllDue() {
        const [rows] = await db.query(`
            SELECT p.*, t.TenantID, u.Name as TenantName, u.Email as TenantEmail,
                   u.PhoneNumber as TenantPhone, a.ApartmentNumber,
                   CASE 
                       WHEN p.DueDate < CURDATE() THEN CONCAT('Overdue by ', DATEDIFF(CURDATE(), p.DueDate), ' days')
                       WHEN p.DueDate = CURDATE() THEN 'Due Today'
                       ELSE CONCAT('Due in ', DATEDIFF(p.DueDate, CURDATE()), ' days')
                   END as DueStatus,
                   DATEDIFF(p.DueDate, CURDATE()) as DaysUntilDue
            FROM payments p
            JOIN tenants t ON p.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            LEFT JOIN apartments a ON t.ApartmentID = a.ApartmentID
            WHERE p.Status = 'Pending' AND p.DueDate IS NOT NULL
            ORDER BY p.DueDate ASC
        `);
        return rows;
    }

    // Update payment due date
    static async updateDueDate(paymentId, dueDate) {
        await db.query(
            'UPDATE payments SET DueDate = ? WHERE PaymentID = ?',
            [dueDate, paymentId]
        );
        return true;
    }

    // Send payment reminder
    static async sendReminder(paymentId) {
        const [payment] = await db.query(`
            SELECT p.*, t.TenantID, u.Name as TenantName, u.Email as TenantEmail,
                   u.PhoneNumber as TenantPhone, a.ApartmentNumber
            FROM payments p
            JOIN tenants t ON p.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            LEFT JOIN apartments a ON t.ApartmentID = a.ApartmentID
            WHERE p.PaymentID = ?
        `, [paymentId]);
        
        if (payment.length === 0) {
            throw new Error('Payment not found');
        }
        
        console.log(`Payment Reminder sent to ${payment[0].TenantName} for amount ${payment[0].Amount}`);
        
        return {
            success: true,
            message: `Reminder sent to ${payment[0].TenantName}`,
            payment: payment[0]
        };
    }
}

module.exports = Payment;
