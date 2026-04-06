const db = require('../database/db');

class Emergency {
    // Create new emergency
    static async create(emergencyData) {
        const { tenantId, apartmentId, category, description, priority, imagePath } = emergencyData;
        const [result] = await db.query(
            'INSERT INTO emergencies (TenantID, ApartmentID, Category, Description, Priority, ImagePath) VALUES (?, ?, ?, ?, ?, ?)',
            [tenantId, apartmentId, category, description, priority, imagePath]
        );
        return result.insertId;
    }

    // Get all emergencies (with pagination)
    static async getAll(limit = 50, offset = 0) {
        const [rows] = await db.query(
            `SELECT 
                e.EmergencyID, 
                e.TenantID, 
                e.ApartmentID, 
                e.Category, 
                e.Description, 
                e.Priority, 
                e.Status, 
                e.ImagePath,
                e.ReportedDate, 
                u.Name as TenantName,
                a.ApartmentNumber
            FROM emergencies e
            JOIN tenants t ON e.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            JOIN apartments a ON e.ApartmentID = a.ApartmentID
            ORDER BY e.ReportedDate DESC
            LIMIT ? OFFSET ?`,
            [limit, offset]
        );
        return rows;
    }

    // Get emergency by ID
    static async findById(emergencyId) {
        const [rows] = await db.query(
            `SELECT 
                e.EmergencyID, 
                e.TenantID, 
                e.ApartmentID, 
                e.Category, 
                e.Description, 
                e.Priority, 
                e.Status, 
                e.ImagePath,
                e.ReportedDate,
                e.ResolvedDate,
                e.Response,
                u.Name as TenantName,
                u.PhoneNumber as TenantPhone,
                a.ApartmentNumber,
                r.Name as ResolvedByName
            FROM emergencies e
            JOIN tenants t ON e.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            JOIN apartments a ON e.ApartmentID = a.ApartmentID
            LEFT JOIN users r ON e.ResolvedBy = r.UserID
            WHERE e.EmergencyID = ?`,
            [emergencyId]
        );
        return rows[0];
    }

    // Get emergencies by tenant
    static async getByTenant(tenantId, limit = 50, offset = 0) {
        const [rows] = await db.query(
            `SELECT 
                e.EmergencyID, 
                e.TenantID, 
                e.ApartmentID, 
                e.Category, 
                e.Description, 
                e.Priority, 
                e.Status, 
                e.ImagePath,
                e.ReportedDate,
                a.ApartmentNumber
            FROM emergencies e
            JOIN apartments a ON e.ApartmentID = a.ApartmentID
            WHERE e.TenantID = ?
            ORDER BY e.ReportedDate DESC
            LIMIT ? OFFSET ?`,
            [tenantId, limit, offset]
        );
        return rows;
    }

    // Get pending emergencies (for landlord/caretaker)
    static async getPending(limit = 50, offset = 0) {
        const [rows] = await db.query(
            `SELECT 
                e.EmergencyID, 
                e.TenantID, 
                e.ApartmentID, 
                e.Category, 
                e.Description, 
                e.Priority, 
                e.Status, 
                e.ImagePath,
                e.ReportedDate, 
                u.Name as TenantName,
                u.PhoneNumber,
                a.ApartmentNumber
            FROM emergencies e
            JOIN tenants t ON e.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            JOIN apartments a ON e.ApartmentID = a.ApartmentID
            WHERE e.Status IN ('Pending', 'In Progress')
            ORDER BY 
                CASE e.Priority
                    WHEN 'High' THEN 1
                    WHEN 'Medium' THEN 2
                    WHEN 'Low' THEN 3
                END,
                e.ReportedDate DESC
            LIMIT ? OFFSET ?`,
            [limit, offset]
        );
        return rows;
    }

    // Update emergency status
    static async updateStatus(emergencyId, status, resolvedBy = null) {
        const query = status === 'Resolved' 
            ? 'UPDATE emergencies SET Status = ?, ResolvedDate = NOW(), ResolvedBy = ? WHERE EmergencyID = ?'
            : 'UPDATE emergencies SET Status = ? WHERE EmergencyID = ?';
        
        const params = status === 'Resolved' 
            ? [status, resolvedBy, emergencyId]
            : [status, emergencyId];

        const [result] = await db.query(query, params);
        return result.affectedRows > 0;
    }

    // Add response to emergency
    static async addResponse(emergencyId, response, resolvedBy) {
        const [result] = await db.query(
            'UPDATE emergencies SET Response = ?, ResolvedBy = ?, Status = ? WHERE EmergencyID = ?',
            [response, resolvedBy, 'Resolved', emergencyId]
        );
        return result.affectedRows > 0;
    }

    // Get high-priority emergencies count
    static async getHighPriorityCount() {
        const [rows] = await db.query(
            'SELECT COUNT(*) as count FROM emergencies WHERE Status != "Resolved" AND Priority = "High"'
        );
        return rows[0].count;
    }

    // Get recent emergencies (last 24 hours)
    static async getRecentEmergencies(limit = 10) {
        const [rows] = await db.query(
            `SELECT 
                e.EmergencyID, 
                e.TenantID, 
                e.ApartmentID, 
                e.Category, 
                e.Description, 
                e.Priority, 
                e.Status, 
                e.ReportedDate, 
                u.Name as TenantName,
                a.ApartmentNumber
            FROM emergencies e
            JOIN tenants t ON e.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            JOIN apartments a ON e.ApartmentID = a.ApartmentID
            WHERE e.ReportedDate >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
            ORDER BY e.ReportedDate DESC
            LIMIT ?`,
            [limit]
        );
        return rows;
    }

    // Delete emergency
    static async delete(emergencyId) {
        const [result] = await db.query('DELETE FROM emergencies WHERE EmergencyID = ?', [emergencyId]);
        return result.affectedRows > 0;
    }
}

module.exports = Emergency;
