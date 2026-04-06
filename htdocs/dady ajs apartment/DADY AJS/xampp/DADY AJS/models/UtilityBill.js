const db = require('../database/db');

class UtilityBill {
    static schemaEnsured = false;

    static async ensureSchema() {
        if (UtilityBill.schemaEnsured) {
            return;
        }

        // Ensure utility_bills has currency support for environments created before currency migration.
        const [currencyColumn] = await db.query(`
            SELECT COLUMN_NAME
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'utility_bills'
              AND COLUMN_NAME = 'Currency'
        `);

        if (currencyColumn.length === 0) {
            await db.query(`
                ALTER TABLE utility_bills
                ADD COLUMN Currency ENUM('GHS', 'USD') DEFAULT 'GHS' AFTER TotalAmount
            `);
        }

        // Link notifications to utility bill and include DateSent explicitly.
        const [utilityBillIdColumn] = await db.query(`
            SELECT COLUMN_NAME
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'notifications'
              AND COLUMN_NAME = 'UtilityBillID'
        `);

        if (utilityBillIdColumn.length === 0) {
            await db.query(`
                ALTER TABLE notifications
                ADD COLUMN UtilityBillID INT NULL AFTER UserID,
                ADD CONSTRAINT fk_notifications_utility_bill
                    FOREIGN KEY (UtilityBillID) REFERENCES utility_bills(BillID) ON DELETE SET NULL
            `);
        }

        const [dateSentColumn] = await db.query(`
            SELECT COLUMN_NAME
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'notifications'
              AND COLUMN_NAME = 'DateSent'
        `);

        if (dateSentColumn.length === 0) {
            await db.query(`
                ALTER TABLE notifications
                ADD COLUMN DateSent DATETIME DEFAULT CURRENT_TIMESTAMP AFTER IsRead
            `);
        }

        UtilityBill.schemaEnsured = true;
    }

    static async create({ tenantId, billingMonth, electricityAmount, waterAmount, garbageAmount, internetAmount, dueDate, currency = 'GHS' }) {
        await UtilityBill.ensureSchema();

        const e = Number(electricityAmount || 0);
        const w = Number(waterAmount || 0);
        const g = Number(garbageAmount || 0);
        const i = Number(internetAmount || 0);
        const totalAmount = e + w + g + i;

        const [result] = await db.query(
            `INSERT INTO utility_bills
                (TenantID, BillingMonth, ElectricityAmount, WaterAmount, GarbageAmount, InternetAmount, TotalAmount, Currency, DueDate)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [tenantId, billingMonth, e, w, g, i, totalAmount, currency, dueDate || null]
        );

        return result.insertId;
    }

    static async getAll() {
        await UtilityBill.ensureSchema();

        const [rows] = await db.query(`
            SELECT ub.*, u.Name AS TenantName, u.PhoneNumber, a.ApartmentNumber
            FROM utility_bills ub
            JOIN tenants t ON ub.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            LEFT JOIN apartments a ON t.ApartmentID = a.ApartmentID
            ORDER BY ub.BillingMonth DESC, ub.CreatedAt DESC
        `);

        return rows;
    }

    static async getByTenant(tenantId) {
        await UtilityBill.ensureSchema();

        const [rows] = await db.query(
            `SELECT *
             FROM utility_bills
             WHERE TenantID = ?
             ORDER BY BillingMonth DESC, CreatedAt DESC`,
            [tenantId]
        );

        return rows;
    }

    static async markAsPaid(billId) {
        await UtilityBill.ensureSchema();

        await db.query(
            'UPDATE utility_bills SET Status = "Paid", PaidDate = NOW() WHERE BillID = ?',
            [billId]
        );

        return true;
    }

    static async notifyTenant(billId) {
        await UtilityBill.ensureSchema();

        const [rows] = await db.query(`
            SELECT ub.BillID, ub.BillingMonth, ub.TotalAmount, ub.Currency, ub.DueDate,
                   t.TenantID, u.UserID, u.Name
            FROM utility_bills ub
            JOIN tenants t ON ub.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            WHERE ub.BillID = ?
            LIMIT 1
        `, [billId]);

        if (!rows.length) {
            return false;
        }

        const bill = rows[0];
        const symbol = bill.Currency === 'GHS' ? '₵' : '$';
        const month = new Date(bill.BillingMonth).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        const due = bill.DueDate ? new Date(bill.DueDate).toLocaleDateString() : 'N/A';

        await db.query(
            `INSERT INTO notifications (UserID, UtilityBillID, Title, Message, Type, DateSent)
             VALUES (?, ?, ?, ?, 'Info', NOW())`,
            [
                bill.UserID,
                bill.BillID,
                `Utility Bill Generated (${month})`,
                `Hello ${bill.Name}, your utility bill for ${month} is ${symbol}${Number(bill.TotalAmount).toFixed(2)}. Due date: ${due}.`
            ]
        );

        return true;
    }
}

module.exports = UtilityBill;
