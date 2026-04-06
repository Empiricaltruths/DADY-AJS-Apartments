const db = require('../database/db');

class Apartment {
    static schemaEnsured = false;

    static async ensureSchema() {
        if (Apartment.schemaEnsured) {
            return;
        }

        const [rentPaidUntilColumn] = await db.query(`
            SELECT COLUMN_NAME
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'apartments'
              AND COLUMN_NAME = 'RentPaidUntil'
        `);

        if (rentPaidUntilColumn.length === 0) {
            await db.query('ALTER TABLE apartments ADD COLUMN RentPaidUntil DATE NULL AFTER Currency');
        }

        const [lastRentPaymentDateColumn] = await db.query(`
            SELECT COLUMN_NAME
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'apartments'
              AND COLUMN_NAME = 'LastRentPaymentDate'
        `);

        if (lastRentPaymentDateColumn.length === 0) {
            await db.query('ALTER TABLE apartments ADD COLUMN LastRentPaymentDate DATETIME NULL AFTER RentPaidUntil');
        }

        Apartment.schemaEnsured = true;
    }

    // Get all apartments
    static async getAll() {
        await Apartment.ensureSchema();
        const [rows] = await db.query('SELECT * FROM apartments ORDER BY ApartmentNumber');
        return rows;
    }

    // Get vacant apartments
    static async getVacant() {
        await Apartment.ensureSchema();
        const [rows] = await db.query('SELECT * FROM apartments WHERE Status = "Vacant" ORDER BY ApartmentNumber');
        return rows;
    }

    // Get apartment by ID
    static async findById(id) {
        await Apartment.ensureSchema();
        const [rows] = await db.query('SELECT * FROM apartments WHERE ApartmentID = ?', [id]);
        return rows[0];
    }

    // Create apartment
    static async create(apartmentData) {
        await Apartment.ensureSchema();
        const { apartmentNumber, floorNumber, rentAmount, bedrooms, bathrooms, apartmentType, isFurnished, currency, description } = apartmentData;
        const [result] = await db.query(
            'INSERT INTO apartments (ApartmentNumber, FloorNumber, RentAmount, Bedrooms, Bathrooms, ApartmentType, IsFurnished, Currency, Description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [apartmentNumber, floorNumber, rentAmount, bedrooms, bathrooms, apartmentType || '2-Bedrooms', isFurnished ? 1 : 0, currency || 'GHS', description]
        );
        return result.insertId;
    }

    // Update apartment status
    static async updateStatus(apartmentId, status) {
        await Apartment.ensureSchema();
        await db.query('UPDATE apartments SET Status = ? WHERE ApartmentID = ?', [status, apartmentId]);
        return true;
    }

    // Update apartment
    static async update(apartmentId, apartmentData) {
        await Apartment.ensureSchema();
        const { apartmentNumber, floorNumber, rentAmount, bedrooms, bathrooms, apartmentType, isFurnished, currency, description } = apartmentData;
        await db.query(
            'UPDATE apartments SET ApartmentNumber = ?, FloorNumber = ?, RentAmount = ?, Bedrooms = ?, Bathrooms = ?, ApartmentType = ?, IsFurnished = ?, Currency = ?, Description = ? WHERE ApartmentID = ?',
            [apartmentNumber, floorNumber, rentAmount, bedrooms, bathrooms, apartmentType || '2-Bedrooms', isFurnished ? 1 : 0, currency || 'GHS', description, apartmentId]
        );
        return true;
    }

    // Delete apartment
    static async delete(apartmentId) {
        await Apartment.ensureSchema();
        await db.query('DELETE FROM apartments WHERE ApartmentID = ?', [apartmentId]);
        return true;
    }

    // Get apartments with tenant info
    static async getAllWithTenants() {
        await Apartment.ensureSchema();
        const [rows] = await db.query(`
            SELECT 
                a.*,
                t.TenantID,
                u.Name as TenantName,
                u.Email as TenantEmail,
                t.MoveInDate
            FROM apartments a
            LEFT JOIN tenants t ON a.ApartmentID = t.ApartmentID AND t.IsActive = TRUE
            LEFT JOIN users u ON t.UserID = u.UserID
            ORDER BY a.FloorNumber, a.ApartmentNumber
        `);
        return rows;
    }

    // Get apartment statistics
    static async getStats() {
        await Apartment.ensureSchema();
        const [rows] = await db.query(`
            SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN Status = 'Occupied' THEN 1 ELSE 0 END) AS occupied,
                SUM(CASE WHEN Status = 'Vacant' THEN 1 ELSE 0 END) AS vacant,
                SUM(CASE WHEN Status = 'Maintenance' THEN 1 ELSE 0 END) AS maintenance
            FROM apartments
        `);

        const stats = rows[0] || {};
        
        return {
            total: parseInt(stats.total, 10) || 0,
            occupied: parseInt(stats.occupied, 10) || 0,
            vacant: parseInt(stats.vacant, 10) || 0,
            maintenance: parseInt(stats.maintenance, 10) || 0
        };
    }

    static async isAnnualRentCovered(apartmentId, date = new Date()) {
        await Apartment.ensureSchema();
        const checkDate = new Date(date);
        const yyyy = checkDate.getFullYear();
        const mm = String(checkDate.getMonth() + 1).padStart(2, '0');
        const dd = String(checkDate.getDate()).padStart(2, '0');
        const asOfDate = `${yyyy}-${mm}-${dd}`;

        const [rows] = await db.query(
            `SELECT ApartmentID, ApartmentNumber, RentPaidUntil
             FROM apartments
             WHERE ApartmentID = ?`,
            [apartmentId]
        );

        if (rows.length === 0) {
            return { isCovered: false, paidUntil: null, apartmentNumber: null };
        }

        const apartment = rows[0];
        const paidUntil = apartment.RentPaidUntil;
        const isCovered = !!paidUntil && String(paidUntil).slice(0, 10) >= asOfDate;

        return {
            isCovered,
            paidUntil,
            apartmentNumber: apartment.ApartmentNumber
        };
    }

    static async markAnnualRentPaid(apartmentId, paidUntilDate) {
        await Apartment.ensureSchema();
        await db.query(
            'UPDATE apartments SET RentPaidUntil = ?, LastRentPaymentDate = NOW() WHERE ApartmentID = ?',
            [paidUntilDate, apartmentId]
        );
        return true;
    }
}

module.exports = Apartment;
