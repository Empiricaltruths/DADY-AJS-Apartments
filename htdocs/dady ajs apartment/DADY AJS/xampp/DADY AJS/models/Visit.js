// Visit Model - Manage apartment viewings scheduled by agents
const db = require('../database/db');

class Visit {
    // Schedule a visit
    static async create(visitData) {
        const query = `
            INSERT INTO Visits 
            (ProspectID, ApartmentID, AgentID, VisitDate, Duration, Status, AgentNotes)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        
        const [result] = await db.query(query, [
            visitData.prospectId,
            visitData.apartmentId,
            visitData.agentId,
            visitData.visitDate,
            visitData.duration || 30,
            visitData.status || 'Scheduled',
            visitData.agentNotes || null
        ]);
        
        // Update prospect status to 'Visiting'
        await db.query('UPDATE Prospects SET Status = "Visiting" WHERE ProspectID = ?', [visitData.prospectId]);
        
        return result.insertId;
    }
    
    // Get all visits for an agent
    static async getByAgent(agentId) {
        const query = `
            SELECT v.*, 
                   p.FirstName, p.LastName, p.Email, p.PhoneNumber,
                   a.ApartmentNumber, a.FloorNumber, a.Bedrooms, a.RentAmount, a.Currency,
                   a.ApartmentType, a.IsFurnished
            FROM Visits v
            JOIN Prospects p ON v.ProspectID = p.ProspectID
            JOIN Apartments a ON v.ApartmentID = a.ApartmentID
            WHERE v.AgentID = ?
            ORDER BY v.VisitDate DESC
        `;
        
        const [rows] = await db.query(query, [agentId]);
        return rows;
    }
    
    // Get upcoming visits for an agent
    static async getUpcoming(agentId) {
        const query = `
            SELECT v.*, 
                   p.FirstName, p.LastName, p.PhoneNumber,
                   a.ApartmentNumber, a.FloorNumber
            FROM Visits v
            JOIN Prospects p ON v.ProspectID = p.ProspectID
            JOIN Apartments a ON v.ApartmentID = a.ApartmentID
            WHERE v.AgentID = ? 
              AND v.VisitDate > NOW() 
              AND v.Status = 'Scheduled'
            ORDER BY v.VisitDate ASC
            LIMIT 10
        `;
        
        const [rows] = await db.query(query, [agentId]);
        return rows;
    }
    
    // Get visit by ID
    static async getById(visitId) {
        const query = `
            SELECT v.*, 
                   p.FirstName, p.LastName, p.Email, p.PhoneNumber, p.ProspectID,
                   a.ApartmentNumber, a.FloorNumber, a.Bedrooms, a.RentAmount,
                   u.Name as AgentName
            FROM Visits v
            JOIN Prospects p ON v.ProspectID = p.ProspectID
            JOIN Apartments a ON v.ApartmentID = a.ApartmentID
            JOIN Users u ON v.AgentID = u.UserID
            WHERE v.VisitID = ?
        `;
        
        const [rows] = await db.query(query, [visitId]);
        return rows[0];
    }
    
    // Update visit
    static async update(visitId, visitData) {
        const query = `
            UPDATE Visits
            SET VisitDate = ?, Duration = ?, Status = ?, 
                ProspectFeedback = ?, AgentNotes = ?, InterestedLevel = ?
            WHERE VisitID = ?
        `;
        
        await db.query(query, [
            visitData.visitDate,
            visitData.duration,
            visitData.status,
            visitData.prospectFeedback || null,
            visitData.agentNotes || null,
            visitData.interestedLevel || null,
            visitId
        ]);
    }
    
    // Update visit status
    static async updateStatus(visitId, status, feedback = null) {
        const query = `
            UPDATE Visits
            SET Status = ?, ProspectFeedback = ?
            WHERE VisitID = ?
        `;
        
        await db.query(query, [status, feedback, visitId]);
    }
    
    // Get visits for a prospect
    static async getByProspect(prospectId) {
        const query = `
            SELECT v.*, 
                   a.ApartmentNumber, a.FloorNumber, a.RentAmount,
                   u.Name as AgentName
            FROM Visits v
            JOIN Apartments a ON v.ApartmentID = a.ApartmentID
            JOIN Users u ON v.AgentID = u.UserID
            WHERE v.ProspectID = ?
            ORDER BY v.VisitDate DESC
        `;
        
        const [rows] = await db.query(query, [prospectId]);
        return rows;
    }
    
    // Get visits for an apartment
    static async getByApartment(apartmentId) {
        const query = `
            SELECT v.*, 
                   p.FirstName, p.LastName, p.PhoneNumber,
                   u.Name as AgentName
            FROM Visits v
            JOIN Prospects p ON v.ProspectID = p.ProspectID
            JOIN Users u ON v.AgentID = u.UserID
            WHERE v.ApartmentID = ?
            ORDER BY v.VisitDate DESC
        `;
        
        const [rows] = await db.query(query, [apartmentId]);
        return rows;
    }
    
    // Cancel visit
    static async cancel(visitId, reason = null) {
        const query = `
            UPDATE Visits
            SET Status = 'Cancelled', 
                AgentNotes = CONCAT(COALESCE(AgentNotes, ''), ' [Cancelled: ', ?, ']')
            WHERE VisitID = ?
        `;
        
        await db.query(query, [reason || 'No reason provided', visitId]);
    }
    
    // Get visit statistics for agent
    static async getStats(agentId) {
        const query = `
            SELECT 
                COUNT(*) as Total,
                SUM(CASE WHEN Status = 'Scheduled' THEN 1 ELSE 0 END) as Scheduled,
                SUM(CASE WHEN Status = 'Completed' THEN 1 ELSE 0 END) as Completed,
                SUM(CASE WHEN Status = 'Cancelled' THEN 1 ELSE 0 END) as Cancelled,
                SUM(CASE WHEN Status = 'No Show' THEN 1 ELSE 0 END) as NoShow,
                SUM(CASE WHEN InterestedLevel = 'High' THEN 1 ELSE 0 END) as HighInterest
            FROM Visits
            WHERE AgentID = ?
        `;
        
        const [rows] = await db.query(query, [agentId]);
        return rows[0];
    }
}

module.exports = Visit;
