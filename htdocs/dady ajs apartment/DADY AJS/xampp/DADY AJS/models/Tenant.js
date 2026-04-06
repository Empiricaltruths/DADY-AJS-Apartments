const db = require('../database/db');

class Tenant {
    static schemaEnsured = false;

    static async ensureSchema() {
        if (Tenant.schemaEnsured) {
            return;
        }

        const [idNumberColumn] = await db.query(`
            SELECT COLUMN_NAME
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'tenants'
              AND COLUMN_NAME = 'IDNumber'
        `);

        if (idNumberColumn.length === 0) {
            await db.query('ALTER TABLE tenants ADD COLUMN IDNumber VARCHAR(50) NULL AFTER ApartmentID');
        }

        Tenant.schemaEnsured = true;
    }

    // Create new tenant
    static async create(tenantData) {
        await Tenant.ensureSchema();
        const { userId, apartmentId, idNumber, moveInDate } = tenantData;
        const [result] = await db.query(
            'INSERT INTO tenants (UserID, ApartmentID, IDNumber, MoveInDate) VALUES (?, ?, ?, ?)',
            [userId, apartmentId, idNumber || null, moveInDate]
        );
        return result.insertId;
    }

    // Get all tenants with user and apartment details
    static async getAll() {
        await Tenant.ensureSchema();
        const [rows] = await db.query(`
            SELECT t.*, u.Name, u.Email, u.PhoneNumber, a.ApartmentNumber, a.FloorNumber
            FROM tenants t
            JOIN users u ON t.UserID = u.UserID
            LEFT JOIN apartments a ON t.ApartmentID = a.ApartmentID
            WHERE t.IsActive = TRUE
            ORDER BY t.TenantID DESC
        `);
        return rows;
    }

    // Get tenant by user ID
    static async findByUserId(userId) {
        await Tenant.ensureSchema();
        const [rows] = await db.query(`
            SELECT t.*, u.Name, u.Email, u.PhoneNumber, a.ApartmentNumber, a.FloorNumber, a.RentAmount
            FROM tenants t
            JOIN users u ON t.UserID = u.UserID
            LEFT JOIN apartments a ON t.ApartmentID = a.ApartmentID
            WHERE t.UserID = ? AND t.IsActive = TRUE
        `, [userId]);
        return rows[0];
    }

    // Get tenant by ID
    static async findById(tenantId) {
        await Tenant.ensureSchema();
        const [rows] = await db.query(`
            SELECT t.*, u.Name, u.Email, u.PhoneNumber, a.ApartmentNumber, a.FloorNumber, a.RentAmount
            FROM tenants t
            JOIN users u ON t.UserID = u.UserID
            LEFT JOIN apartments a ON t.ApartmentID = a.ApartmentID
            WHERE t.TenantID = ?
        `, [tenantId]);
        return rows[0];
    }

    // Update tenant policy acceptance
    static async acceptPolicy(tenantId, policyId) {
        await db.query(
            'UPDATE tenants SET PolicyAccepted = TRUE, PolicyAcceptedDate = NOW() WHERE TenantID = ?',
            [tenantId]
        );
        
        // Record acceptance
        await db.query(
            'INSERT INTO tenant_policy_acceptance (TenantID, PolicyID) VALUES (?, ?)',
            [tenantId, policyId]
        );
        return true;
    }

    // Check if tenant accepted latest policy
    static async hasAcceptedLatestPolicy(tenantId) {
        const [policy] = await db.query(
            'SELECT PolicyID FROM policies WHERE IsActive = TRUE ORDER BY UploadDate DESC LIMIT 1'
        );
        
        if (policy.length === 0) return true; // No policy exists
        
        const [acceptance] = await db.query(
            'SELECT * FROM tenant_policy_acceptance WHERE TenantID = ? AND PolicyID = ?',
            [tenantId, policy[0].PolicyID]
        );
        
        return acceptance.length > 0;
    }

    // Update rent status
    static async updateRentStatus(tenantId, status) {
        await db.query('UPDATE tenants SET RentStatus = ? WHERE TenantID = ?', [status, tenantId]);
        return true;
    }

    // Assign apartment to tenant
    static async assignApartment(tenantId, apartmentId, moveInDate) {
        await db.query(
            'UPDATE tenants SET ApartmentID = ?, MoveInDate = ? WHERE TenantID = ?',
            [apartmentId, moveInDate, tenantId]
        );
        // Update apartment status to Occupied
        await db.query('UPDATE apartments SET Status = "Occupied" WHERE ApartmentID = ?', [apartmentId]);
        return true;
    }

    // Unassign apartment from tenant
    static async unassignApartment(tenantId) {
        const tenant = await this.findById(tenantId);
        if (tenant && tenant.ApartmentID) {
            await db.query('UPDATE apartments SET Status = "Vacant" WHERE ApartmentID = ?', [tenant.ApartmentID]);
        }
        await db.query('UPDATE tenants SET ApartmentID = NULL, MoveOutDate = NOW() WHERE TenantID = ?', [tenantId]);
        return true;
    }

    // Move out tenant
    static async moveOut(tenantId) {
        await db.query(
            'UPDATE tenants SET MoveOutDate = NOW(), IsActive = FALSE WHERE TenantID = ?',
            [tenantId]
        );
        return true;
    }
}

module.exports = Tenant;
