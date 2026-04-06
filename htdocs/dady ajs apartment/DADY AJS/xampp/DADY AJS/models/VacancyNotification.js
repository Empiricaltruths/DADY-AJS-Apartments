// VacancyNotification Model - Notify agents about vacant apartments
const db = require('../database/db');

class VacancyNotification {
    // Create notification for vacancy (notify all agents or specific agent)
    static async create(apartmentId, agentId = null) {
        const [apartment] = await db.query(
            'SELECT * FROM Apartments WHERE ApartmentID = ?', 
            [apartmentId]
        );
        
        if (!apartment || apartment.length === 0) {
            throw new Error('Apartment not found');
        }
        
        const apt = apartment[0];
        const title = `New Vacancy: Apt ${apt.ApartmentNumber}`;
        const message = `${apt.ApartmentType || apt.Bedrooms + '-Bedroom'} apartment on Floor ${apt.FloorNumber} is now available. Rent: ${apt.Currency === 'GHS' ? '₵' : '$'}${apt.RentAmount}/year`;
        
        if (agentId) {
            // Notify specific agent
            const query = `
                INSERT INTO VacancyNotifications 
                (ApartmentID, AgentID, Title, Message, Priority)
                VALUES (?, ?, ?, ?, 'Normal')
            `;
            const [result] = await db.query(query, [apartmentId, agentId, title, message]);
            return result.insertId;
        } else {
            // Notify all agents
            const [agents] = await db.query('SELECT UserID FROM Users WHERE Role = "agent"');
            
            for (const agent of agents) {
                const query = `
                    INSERT INTO VacancyNotifications 
                    (ApartmentID, AgentID, Title, Message, Priority)
                    VALUES (?, ?, ?, ?, 'Normal')
                `;
                await db.query(query, [apartmentId, agent.UserID, title, message]);
            }
            
            return agents.length;
        }
    }
    
    // Get unread notifications for agent
    static async getUnread(agentId) {
        const query = `
            SELECT vn.*, 
                   a.ApartmentNumber, a.FloorNumber, a.Bedrooms, a.RentAmount, 
                   a.Currency, a.ApartmentType, a.Status as ApartmentStatus
            FROM VacancyNotifications vn
            JOIN Apartments a ON vn.ApartmentID = a.ApartmentID
            WHERE vn.AgentID = ? AND vn.Status = 'Unread'
            ORDER BY vn.DateSent DESC
        `;
        
        const [rows] = await db.query(query, [agentId]);
        return rows;
    }
    
    // Get all notifications for agent
    static async getByAgent(agentId, limit = 50) {
        const query = `
            SELECT vn.*, 
                   a.ApartmentNumber, a.FloorNumber, a.Bedrooms, a.RentAmount,
                   a.Currency, a.ApartmentType, a.Status as ApartmentStatus
            FROM VacancyNotifications vn
            JOIN Apartments a ON vn.ApartmentID = a.ApartmentID
            WHERE vn.AgentID = ?
            ORDER BY vn.DateSent DESC
            LIMIT ?
        `;
        
        const [rows] = await db.query(query, [agentId, limit]);
        return rows;
    }
    
    // Mark notification as read
    static async markAsRead(notificationId) {
        const query = `
            UPDATE VacancyNotifications
            SET Status = 'Read', DateRead = NOW()
            WHERE NotificationID = ?
        `;
        
        await db.query(query, [notificationId]);
    }
    
    // Mark all as read for agent
    static async markAllAsRead(agentId) {
        const query = `
            UPDATE VacancyNotifications
            SET Status = 'Read', DateRead = NOW()
            WHERE AgentID = ? AND Status = 'Unread'
        `;
        
        await db.query(query, [agentId]);
    }
    
    // Archive notification
    static async archive(notificationId) {
        const query = 'UPDATE VacancyNotifications SET Status = "Archived" WHERE NotificationID = ?';
        await db.query(query, [notificationId]);
    }
    
    // Delete notification
    static async delete(notificationId) {
        const query = 'DELETE FROM VacancyNotifications WHERE NotificationID = ?';
        await db.query(query, [notificationId]);
    }
    
    // Get unread count for agent
    static async getUnreadCount(agentId) {
        const query = `
            SELECT COUNT(*) as UnreadCount
            FROM VacancyNotifications
            WHERE AgentID = ? AND Status = 'Unread'
        `;
        
        const [rows] = await db.query(query, [agentId]);
        return rows[0].UnreadCount;
    }
}

module.exports = VacancyNotification;
