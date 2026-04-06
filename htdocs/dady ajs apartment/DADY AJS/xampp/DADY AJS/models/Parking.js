const db = require('../database/db');

class Parking {
    // Register car
    static async register(parkingData) {
        const { tenantId, carPlateNumber, slotNumber } = parkingData;
        
        // Check if tenant already has a car registered
        const [existing] = await db.query(
            'SELECT * FROM parking_records WHERE TenantID = ? AND IsActive = TRUE',
            [tenantId]
        );
        
        if (existing.length > 0) {
            throw new Error('Tenant already has a car registered. Only one car per tenant is allowed.');
        }
        
        const [result] = await db.query(
            'INSERT INTO parking_records (TenantID, CarPlateNumber, SlotNumber) VALUES (?, ?, ?)',
            [tenantId, carPlateNumber, slotNumber]
        );
        return result.insertId;
    }

    // Get all parking records
    static async getAll() {
        const [rows] = await db.query(`
            SELECT pr.*, u.Name as TenantName, a.ApartmentNumber
            FROM parking_records pr
            JOIN tenants t ON pr.TenantID = t.TenantID
            JOIN users u ON t.UserID = u.UserID
            LEFT JOIN apartments a ON t.ApartmentID = a.ApartmentID
            WHERE pr.IsActive = TRUE
            ORDER BY pr.SlotNumber
        `);
        return rows;
    }

    // Get parking by tenant
    static async findByTenant(tenantId) {
        const [rows] = await db.query(
            'SELECT * FROM parking_records WHERE TenantID = ? AND IsActive = TRUE',
            [tenantId]
        );
        return rows[0];
    }

    // Remove parking record
    static async remove(parkingId) {
        await db.query('UPDATE parking_records SET IsActive = FALSE WHERE ParkingID = ?', [parkingId]);
        return true;
    }

    // Update parking record
    static async update(parkingId, carPlateNumber, slotNumber) {
        await db.query(
            'UPDATE parking_records SET CarPlateNumber = ?, SlotNumber = ? WHERE ParkingID = ?',
            [carPlateNumber, slotNumber, parkingId]
        );
        return true;
    }

    // Get available slots
    static async getAvailableSlots() {
        const totalSlots = 50; // Assuming 50 slots
        const [occupied] = await db.query(
            'SELECT COUNT(*) as count FROM parking_records WHERE IsActive = TRUE'
        );
        return totalSlots - occupied[0].count;
    }
}

module.exports = Parking;
