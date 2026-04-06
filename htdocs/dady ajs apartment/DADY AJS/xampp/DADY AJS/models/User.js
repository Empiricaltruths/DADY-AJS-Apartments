const db = require('../database/db');

class User {
    // Get user by email
    static async findByEmail(email) {
        const [rows] = await db.query('SELECT * FROM users WHERE Email = ?', [email]);
        return rows[0];
    }

    // Get user by ID
    static async findById(id) {
        const [rows] = await db.query('SELECT * FROM users WHERE UserID = ?', [id]);
        return rows[0];
    }

    // Create new user
    static async create(userData) {
        const { name, email, password, role, phoneNumber } = userData;
        const [result] = await db.query(
            'INSERT INTO users (Name, Email, Password, Role, PhoneNumber) VALUES (?, ?, ?, ?, ?)',
            [name, email, password, role, phoneNumber]
        );
        return result.insertId;
    }

    // Get all users by role
    static async findByRole(role) {
        const [rows] = await db.query('SELECT * FROM users WHERE Role = ?', [role]);
        return rows;
    }

    // Update user
    static async update(userId, userData) {
        const { name, email, phoneNumber } = userData;
        await db.query(
            'UPDATE users SET Name = ?, Email = ?, PhoneNumber = ? WHERE UserID = ?',
            [name, email, phoneNumber, userId]
        );
        return true;
    }

    // Delete user
    static async delete(userId) {
        await db.query('DELETE FROM users WHERE UserID = ?', [userId]);
        return true;
    }

    // Get all users
    static async getAll() {
        const [rows] = await db.query('SELECT UserID, Name, Email, Role, PhoneNumber, CreatedAt FROM users');
        return rows;
    }

    // Update password
    static async updatePassword(userId, hashedPassword) {
        await db.query(
            'UPDATE users SET Password = ? WHERE UserID = ?',
            [hashedPassword, userId]
        );
        return true;
    }

    // Create password reset token
    static async createResetToken(email) {
        const user = await this.findByEmail(email);
        if (!user) return null;

        // Generate reset token (valid for 24 hours)
        const token = require('crypto').randomBytes(32).toString('hex');
        const tokenHash = require('crypto').createHash('sha256').update(token).digest('hex');
        const resetExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

        await db.query(
            'UPDATE users SET PasswordResetToken = ?, PasswordResetExpires = ? WHERE UserID = ?',
            [tokenHash, resetExpires, user.UserID]
        );

        return { token, user };
    }

    // Verify reset token
    static async verifyResetToken(email, token) {
        const user = await this.findByEmail(email);
        if (!user) return null;

        const tokenHash = require('crypto').createHash('sha256').update(token).digest('hex');
        const now = new Date();

        if (user.PasswordResetToken === tokenHash && user.PasswordResetExpires > now) {
            return user;
        }

        return null;
    }

    // Clear reset token
    static async clearResetToken(userId) {
        await db.query(
            'UPDATE users SET PasswordResetToken = NULL, PasswordResetExpires = NULL WHERE UserID = ?',
            [userId]
        );
        return true;
    }
}

module.exports = User;
