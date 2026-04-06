const db = require('../database/db');

class Announcement {
    // Create new announcement
    static async create(announcementData) {
        const { title, message, postedBy, priority } = announcementData;
        const [result] = await db.query(
            'INSERT INTO announcements (Title, Message, PostedBy, Priority) VALUES (?, ?, ?, ?)',
            [title, message, postedBy, priority]
        );
        return result.insertId;
    }

    // Get all active announcements
    static async getAll() {
        const [rows] = await db.query(`
            SELECT a.*, u.Name as PostedByName
            FROM announcements a
            JOIN users u ON a.PostedBy = u.UserID
            WHERE a.IsActive = TRUE
            ORDER BY a.DatePosted DESC
        `);
        return rows;
    }

    // Get announcement by ID
    static async findById(announcementId) {
        const [rows] = await db.query(`
            SELECT a.*, u.Name as PostedByName
            FROM announcements a
            JOIN users u ON a.PostedBy = u.UserID
            WHERE a.AnnouncementID = ?
        `, [announcementId]);
        return rows[0];
    }

    // Update announcement
    static async update(announcementId, announcementData) {
        const { title, message, priority } = announcementData;
        await db.query(
            'UPDATE announcements SET Title = ?, Message = ?, Priority = ? WHERE AnnouncementID = ?',
            [title, message, priority, announcementId]
        );
        return true;
    }

    // Delete (deactivate) announcement
    static async delete(announcementId) {
        await db.query('UPDATE announcements SET IsActive = FALSE WHERE AnnouncementID = ?', [announcementId]);
        return true;
    }

    // Get recent announcements (last 5)
    static async getRecent() {
        const [rows] = await db.query(`
            SELECT a.*, u.Name as PostedByName
            FROM announcements a
            JOIN users u ON a.PostedBy = u.UserID
            WHERE a.IsActive = TRUE
            ORDER BY a.DatePosted DESC
            LIMIT 5
        `);
        return rows;
    }
}

module.exports = Announcement;
