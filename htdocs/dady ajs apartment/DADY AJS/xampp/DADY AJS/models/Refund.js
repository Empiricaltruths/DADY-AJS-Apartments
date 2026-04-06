const db = require('../database/db');

class Refund {
    static schemaEnsured = false;

    static async ensureSchema() {
        if (Refund.schemaEnsured) {
            return;
        }

        await db.query(`
            CREATE TABLE IF NOT EXISTS refund_requests (
                RefundID INT AUTO_INCREMENT PRIMARY KEY,
                TenantID INT NOT NULL,
                RefundType ENUM('Security Deposit', 'Overpaid Utility Bill', 'Other') NOT NULL,
                Amount DECIMAL(10, 2) NOT NULL,
                Reason TEXT NOT NULL,
                Status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending',
                RequestedDate DATETIME DEFAULT CURRENT_TIMESTAMP,
                ReviewedBy INT NULL,
                ReviewedDate DATETIME NULL,
                ReviewNote TEXT,
                FOREIGN KEY (TenantID) REFERENCES tenants(TenantID) ON DELETE CASCADE,
                FOREIGN KEY (ReviewedBy) REFERENCES users(UserID) ON DELETE SET NULL
            )
        `);

        Refund.schemaEnsured = true;
    }

    static async create(refundData) {
        const { tenantId, refundType, amount, reason } = refundData;
        await Refund.ensureSchema();

        const [result] = await db.query(
            `INSERT INTO refund_requests (TenantID, RefundType, Amount, Reason)
             VALUES (?, ?, ?, ?)`,
            [tenantId, refundType, amount, reason]
        );

        return result.insertId;
    }

    static async getAll() {
        await Refund.ensureSchema();

        const [rows] = await db.query(`
            SELECT rr.*, u.Name AS TenantName, u.Email AS TenantEmail, u.PhoneNumber AS TenantPhone
            FROM refund_requests rr
            JOIN tenants t ON rr.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            ORDER BY rr.RequestedDate DESC
        `);

        return rows;
    }

    static async getByTenant(tenantId) {
        await Refund.ensureSchema();

        const [rows] = await db.query(
            `SELECT *
             FROM refund_requests
             WHERE TenantID = ?
             ORDER BY RequestedDate DESC`,
            [tenantId]
        );

        return rows;
    }

    static async review(refundId, reviewerUserId, status, reviewNote) {
        await Refund.ensureSchema();

        await db.query(
            `UPDATE refund_requests
             SET Status = ?, ReviewedBy = ?, ReviewedDate = NOW(), ReviewNote = ?
             WHERE RefundID = ?`,
            [status, reviewerUserId, reviewNote || null, refundId]
        );

        return true;
    }
}

module.exports = Refund;
