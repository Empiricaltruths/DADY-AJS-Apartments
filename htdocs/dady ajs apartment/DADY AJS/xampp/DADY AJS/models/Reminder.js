const db = require('../database/db');

class Reminder {
    static schemaEnsured = false;

    static async ensureSchema() {
        if (Reminder.schemaEnsured) {
            return;
        }

        await db.query(`
            CREATE TABLE IF NOT EXISTS rent_reminders (
                ReminderID INT AUTO_INCREMENT PRIMARY KEY,
                TenantID INT NOT NULL,
                ReminderType ENUM('2 Month Reminder', '1 Month Reminder', 'Renewal Alert') NOT NULL,
                ReminderStatus ENUM('Sent', 'Active', 'Pending') NOT NULL,
                RentExpiryDate DATE NOT NULL,
                Message VARCHAR(255) NOT NULL,
                CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                CreatedBy INT NULL,
                FOREIGN KEY (TenantID) REFERENCES tenants(TenantID) ON DELETE CASCADE,
                FOREIGN KEY (CreatedBy) REFERENCES users(UserID) ON DELETE SET NULL,
                UNIQUE KEY uniq_reminder (TenantID, ReminderType, RentExpiryDate)
            )
        `);

        Reminder.schemaEnsured = true;
    }

    static computeNextRentExpiry(moveInDate) {
        const today = new Date();
        const base = new Date(moveInDate);

        if (Number.isNaN(base.getTime())) {
            return null;
        }

        let expiry = new Date(base);
        while (expiry < today) {
            expiry.setFullYear(expiry.getFullYear() + 1);
        }

        expiry.setHours(0, 0, 0, 0);
        return expiry;
    }

    static daysBetween(fromDate, toDate) {
        const msPerDay = 24 * 60 * 60 * 1000;
        const from = new Date(fromDate);
        const to = new Date(toDate);
        from.setHours(0, 0, 0, 0);
        to.setHours(0, 0, 0, 0);
        return Math.ceil((to - from) / msPerDay);
    }

    static resolveReminderLevel(daysLeft) {
        if (daysLeft <= 7) {
            return {
                type: 'Renewal Alert',
                status: 'Pending',
                message: 'Rent expires in 7 days. Renew or vacate room.'
            };
        }

        if (daysLeft <= 30) {
            return {
                type: '1 Month Reminder',
                status: 'Active',
                message: 'Rent due in 1 month.'
            };
        }

        if (daysLeft <= 60) {
            return {
                type: '2 Month Reminder',
                status: 'Sent',
                message: 'Rent due in 2 months.'
            };
        }

        return null;
    }

    static async createOrUpdate(tenantId, expiryDate, level, createdBy) {
        await Reminder.ensureSchema();

        const expiry = expiryDate.toISOString().slice(0, 10);

        await db.query(
            `INSERT INTO rent_reminders
                (TenantID, ReminderType, ReminderStatus, RentExpiryDate, Message, CreatedBy)
             VALUES (?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                ReminderStatus = VALUES(ReminderStatus),
                Message = VALUES(Message),
                CreatedBy = VALUES(CreatedBy),
                CreatedAt = CURRENT_TIMESTAMP`,
            [tenantId, level.type, level.status, expiry, level.message, createdBy || null]
        );
    }

    static async generateCurrent(createdBy) {
        await Reminder.ensureSchema();

        const [tenants] = await db.query(`
            SELECT t.TenantID, t.MoveInDate, u.Name AS TenantName
            FROM tenants t
            JOIN users u ON t.UserID = u.UserID
            WHERE t.IsActive = TRUE
              AND t.MoveInDate IS NOT NULL
        `);

        const today = new Date();
        let generated = 0;

        for (const tenant of tenants) {
            const nextExpiry = Reminder.computeNextRentExpiry(tenant.MoveInDate);
            if (!nextExpiry) {
                continue;
            }

            const daysLeft = Reminder.daysBetween(today, nextExpiry);
            const level = Reminder.resolveReminderLevel(daysLeft);
            if (!level) {
                continue;
            }

            await Reminder.createOrUpdate(tenant.TenantID, nextExpiry, level, createdBy);
            generated += 1;
        }

        return generated;
    }

    static async getAll() {
        await Reminder.ensureSchema();

        const [rows] = await db.query(`
            SELECT rr.*, u.Name AS TenantName
            FROM rent_reminders rr
            JOIN tenants t ON rr.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            ORDER BY rr.RentExpiryDate ASC, rr.CreatedAt DESC
        `);

        return rows;
    }

    static async getByTenant(tenantId) {
        await Reminder.ensureSchema();

        const [rows] = await db.query(
            `SELECT *
             FROM rent_reminders
             WHERE TenantID = ?
             ORDER BY RentExpiryDate ASC, CreatedAt DESC`,
            [tenantId]
        );

        return rows;
    }
}

module.exports = Reminder;
