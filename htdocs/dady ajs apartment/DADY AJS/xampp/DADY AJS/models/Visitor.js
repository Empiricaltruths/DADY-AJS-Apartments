const db = require('../database/db');

class Visitor {
    static schemaEnsured = false;

    static async ensureSchema() {
        if (Visitor.schemaEnsured) {
            return;
        }

        await db.query(`
            CREATE TABLE IF NOT EXISTS visitor_registrations (
                VisitorID INT AUTO_INCREMENT PRIMARY KEY,
                TenantID INT NOT NULL,
                VisitorName VARCHAR(120) NOT NULL,
                PhoneNumber VARCHAR(30) NOT NULL,
                VisitDate DATE NOT NULL,
                RoomNumber VARCHAR(30),
                Status ENUM('Registered', 'Verified', 'Completed', 'Cancelled') DEFAULT 'Registered',
                Notes TEXT,
                VerifiedBy INT NULL,
                VerifiedAt DATETIME NULL,
                CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (TenantID) REFERENCES tenants(TenantID) ON DELETE CASCADE,
                FOREIGN KEY (VerifiedBy) REFERENCES users(UserID) ON DELETE SET NULL
            )
        `);

        Visitor.schemaEnsured = true;
    }

    static async create(visitorData) {
        const { tenantId, visitorName, phoneNumber, visitDate, roomNumber, notes } = visitorData;
        await Visitor.ensureSchema();

        const [result] = await db.query(
            `INSERT INTO visitor_registrations
             (TenantID, VisitorName, PhoneNumber, VisitDate, RoomNumber, Notes)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [tenantId, visitorName, phoneNumber, visitDate, roomNumber || null, notes || null]
        );

        return result.insertId;
    }

    static async getAll() {
        await Visitor.ensureSchema();

        const [rows] = await db.query(`
            SELECT vr.*, u.Name AS TenantName, u.PhoneNumber AS TenantPhone
            FROM visitor_registrations vr
            JOIN tenants t ON vr.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            ORDER BY vr.VisitDate DESC, vr.CreatedAt DESC
        `);

        return rows;
    }

    static async getByTenant(tenantId) {
        await Visitor.ensureSchema();

        const [rows] = await db.query(
            `SELECT *
             FROM visitor_registrations
             WHERE TenantID = ?
             ORDER BY VisitDate DESC, CreatedAt DESC`,
            [tenantId]
        );

        return rows;
    }

    static async verify(visitorId, verifierUserId, status = 'Verified') {
        await Visitor.ensureSchema();

        await db.query(
            `UPDATE visitor_registrations
             SET Status = ?, VerifiedBy = ?, VerifiedAt = NOW()
             WHERE VisitorID = ?`,
            [status, verifierUserId, visitorId]
        );

        return true;
    }
}

module.exports = Visitor;
