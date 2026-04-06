const db = require('../database/db');

class Complaint {
    // Create new complaint
    static async create(complaintData) {
        const { tenantId, category, description, priority } = complaintData;
        const [result] = await db.query(
            'INSERT INTO complaints (TenantID, Category, Description, Priority) VALUES (?, ?, ?, ?)',
            [tenantId, category, description, priority]
        );
        return result.insertId;
    }

    // Get all complaints
    static async getAll() {
        const [rows] = await db.query(`
            SELECT c.*, u.Name as TenantName, u.Email, a.ApartmentNumber,
                   r.Name as ResolvedByName
            FROM complaints c
            JOIN tenants t ON c.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            LEFT JOIN apartments a ON t.ApartmentID = a.ApartmentID
            LEFT JOIN users r ON c.ResolvedBy = r.UserID
            ORDER BY c.SubmittedDate DESC
        `);
        return rows;
    }

    // Get complaints by tenant
    static async findByTenant(tenantId) {
        const [rows] = await db.query(`
            SELECT c.*, r.Name as ResolvedByName
            FROM complaints c
            LEFT JOIN users r ON c.ResolvedBy = r.UserID
            WHERE c.TenantID = ?
            ORDER BY c.SubmittedDate DESC
        `, [tenantId]);
        return rows;
    }

    // Get pending complaints
    static async getPending() {
        const [rows] = await db.query(`
            SELECT c.*, u.Name as TenantName, u.Email, a.ApartmentNumber
            FROM complaints c
            JOIN tenants t ON c.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            LEFT JOIN apartments a ON t.ApartmentID = a.ApartmentID
            WHERE c.Status = 'Pending'
            ORDER BY c.Priority DESC, c.SubmittedDate ASC
        `);
        return rows;
    }

    // Update complaint status
    static async updateStatus(complaintId, status, resolvedBy, response) {
        const resolvedDate = (status === 'Resolved' || status === 'Closed') ? new Date() : null;
        
        await db.query(
            'UPDATE complaints SET Status = ?, ResolvedBy = ?, Response = ?, ResolvedDate = ? WHERE ComplaintID = ?',
            [status, resolvedBy, response, resolvedDate, complaintId]
        );
        return true;
    }

    // Get complaint by ID
    static async findById(complaintId) {
        const [rows] = await db.query(`
            SELECT c.*, u.Name as TenantName, u.Email, a.ApartmentNumber,
                   r.Name as ResolvedByName
            FROM complaints c
            JOIN tenants t ON c.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            LEFT JOIN apartments a ON t.ApartmentID = a.ApartmentID
            LEFT JOIN users r ON c.ResolvedBy = r.UserID
            WHERE c.ComplaintID = ?
        `, [complaintId]);
        return rows[0];
    }

    // Get complaint statistics
    static async getStats() {
        const [total] = await db.query('SELECT COUNT(*) as total FROM complaints');
        const [pending] = await db.query('SELECT COUNT(*) as pending FROM complaints WHERE Status = "Pending"');
        const [resolved] = await db.query('SELECT COUNT(*) as resolved FROM complaints WHERE Status = "Resolved"');
        
        return {
            total: parseInt(total[0].total) || 0,
            pending: parseInt(pending[0].pending) || 0,
            resolved: parseInt(resolved[0].resolved) || 0
        };
    }
}

module.exports = Complaint;
