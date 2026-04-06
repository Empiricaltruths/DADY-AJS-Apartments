// Prospect Model - Manage potential tenants contacted by agents
const db = require('../database/db');

class Prospect {
    // Create new prospect
    static async create(prospectData) {
        const query = `
            INSERT INTO Prospects 
            (AgentID, FirstName, LastName, Email, PhoneNumber, InterestedApartmentType, Budget, Status, Notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        const [result] = await db.query(query, [
            prospectData.agentId,
            prospectData.firstName,
            prospectData.lastName,
            prospectData.email,
            prospectData.phoneNumber,
            prospectData.interestedApartmentType || null,
            prospectData.budget || null,
            prospectData.status || 'New',
            prospectData.notes || null
        ]);
        
        return result.insertId;
    }
    
    // Get all prospects for an agent
    static async getByAgent(agentId) {
        const query = `
            SELECT p.*, 
                   COUNT(DISTINCT v.VisitID) as TotalVisits,
                   MAX(v.VisitDate) as LastVisitDate
            FROM Prospects p
            LEFT JOIN Visits v ON p.ProspectID = v.ProspectID
            WHERE p.AgentID = ?
            GROUP BY p.ProspectID
            ORDER BY p.DateContacted DESC
        `;
        
        const [rows] = await db.query(query, [agentId]);
        return rows;
    }
    
    // Get all prospects (for admin/landlord)
    static async getAll() {
        const query = `
            SELECT p.*, 
                   u.Name as AgentName,
                   COUNT(DISTINCT v.VisitID) as TotalVisits
            FROM Prospects p
            LEFT JOIN Users u ON p.AgentID = u.UserID
            LEFT JOIN Visits v ON p.ProspectID = v.ProspectID
            GROUP BY p.ProspectID
            ORDER BY p.DateContacted DESC
        `;
        
        const [rows] = await db.query(query);
        return rows;
    }
    
    // Get prospect by ID
    static async getById(prospectId) {
        const query = `
            SELECT p.*, 
                   u.Name as AgentName,
                   u.Email as AgentEmail
            FROM Prospects p
            LEFT JOIN Users u ON p.AgentID = u.UserID
            WHERE p.ProspectID = ?
        `;
        
        const [rows] = await db.query(query, [prospectId]);
        return rows[0];
    }
    
    // Update prospect
    static async update(prospectId, prospectData) {
        const query = `
            UPDATE Prospects
            SET FirstName = ?, LastName = ?, Email = ?, PhoneNumber = ?, 
                InterestedApartmentType = ?, Budget = ?, Status = ?, Notes = ?
            WHERE ProspectID = ?
        `;
        
        await db.query(query, [
            prospectData.firstName,
            prospectData.lastName,
            prospectData.email,
            prospectData.phoneNumber,
            prospectData.interestedApartmentType || null,
            prospectData.budget || null,
            prospectData.status,
            prospectData.notes || null,
            prospectId
        ]);
    }
    
    // Update prospect status
    static async updateStatus(prospectId, status) {
        const query = 'UPDATE Prospects SET Status = ? WHERE ProspectID = ?';
        await db.query(query, [status, prospectId]);
    }
    
    // Delete prospect
    static async delete(prospectId) {
        const query = 'DELETE FROM Prospects WHERE ProspectID = ?';
        await db.query(query, [prospectId]);
    }
    
    // Get prospects by status
    static async getByStatus(agentId, status) {
        const query = `
            SELECT p.*, 
                   COUNT(DISTINCT v.VisitID) as TotalVisits
            FROM Prospects p
            LEFT JOIN Visits v ON p.ProspectID = v.ProspectID
            WHERE p.AgentID = ? AND p.Status = ?
            GROUP BY p.ProspectID
            ORDER BY p.DateContacted DESC
        `;
        
        const [rows] = await db.query(query, [agentId, status]);
        return rows;
    }
    
    // Get statistics for agent
    static async getStats(agentId) {
        const query = `
            SELECT 
                COUNT(*) as Total,
                SUM(CASE WHEN Status = 'New' THEN 1 ELSE 0 END) as New,
                SUM(CASE WHEN Status = 'Contacted' THEN 1 ELSE 0 END) as Contacted,
                SUM(CASE WHEN Status = 'Visiting' THEN 1 ELSE 0 END) as Visiting,
                SUM(CASE WHEN Status = 'Applied' THEN 1 ELSE 0 END) as Applied,
                SUM(CASE WHEN Status = 'Approved' THEN 1 ELSE 0 END) as Approved,
                SUM(CASE WHEN Status = 'Moved In' THEN 1 ELSE 0 END) as MovedIn
            FROM Prospects
            WHERE AgentID = ?
        `;
        
        const [rows] = await db.query(query, [agentId]);
        return rows[0];
    }
    
    // Convert prospect to tenant (during move-in process)
    static async convertToTenant(prospectId, tenantId) {
        await this.updateStatus(prospectId, 'Moved In');
        
        // Link prospect to tenant for commission tracking
        const query = 'UPDATE Prospects SET Notes = CONCAT(Notes, " [Converted to Tenant ID: ", ?, "]") WHERE ProspectID = ?';
        await db.query(query, [tenantId, prospectId]);
    }
}

module.exports = Prospect;
