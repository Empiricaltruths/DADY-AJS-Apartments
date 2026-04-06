const db = require('../database/db');

class Policy {
    // Get active policy
    static async getActive() {
        const [rows] = await db.query(
            'SELECT * FROM policies WHERE IsActive = TRUE ORDER BY UploadDate DESC LIMIT 1'
        );
        return rows[0];
    }

    // Get all policies
    static async getAll() {
        const [rows] = await db.query('SELECT * FROM policies ORDER BY UploadDate DESC');
        return rows;
    }

    // Create new policy
    static async create(policyData) {
        const { title, description, version, uploadedBy } = policyData;
        
        // Deactivate all previous policies
        await db.query('UPDATE policies SET IsActive = FALSE');
        
        // Create new policy
        const [result] = await db.query(
            'INSERT INTO policies (Title, Description, Version, UploadedBy) VALUES (?, ?, ?, ?)',
            [title, description, version, uploadedBy]
        );
        
        // Reset all tenant policy acceptance
        await db.query('UPDATE tenants SET PolicyAccepted = FALSE, PolicyAcceptedDate = NULL');
        
        return result.insertId;
    }

    // Get tenant acceptance status
    static async getTenantAcceptance(policyId) {
        const [rows] = await db.query(`
            SELECT tpa.*, u.Name as TenantName, a.ApartmentNumber
            FROM tenant_policy_acceptance tpa
            JOIN tenants t ON tpa.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            LEFT JOIN apartments a ON t.ApartmentID = a.ApartmentID
            WHERE tpa.PolicyID = ?
            ORDER BY tpa.AcceptedDate DESC
        `, [policyId]);
        return rows;
    }

    // Get tenants who haven't accepted policy
    static async getUnacceptedTenants(policyId) {
        const [rows] = await db.query(`
            SELECT t.TenantID, u.Name, u.Email, a.ApartmentNumber
            FROM tenants t
            JOIN users u ON t.UserID = u.UserID
            LEFT JOIN apartments a ON t.ApartmentID = a.ApartmentID
            WHERE t.IsActive = TRUE
            AND t.TenantID NOT IN (
                SELECT TenantID FROM tenant_policy_acceptance WHERE PolicyID = ?
            )
        `, [policyId]);
        return rows;
    }
}

module.exports = Policy;
