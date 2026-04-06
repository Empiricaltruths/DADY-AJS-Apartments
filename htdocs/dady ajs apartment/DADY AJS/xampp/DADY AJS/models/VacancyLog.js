const db = require('../database/db');

class VacancyLog {
    static async ensureTables() {
        await db.query(`
            CREATE TABLE IF NOT EXISTS vacancy_logs (
                LogID INT AUTO_INCREMENT PRIMARY KEY,
                ApartmentID INT NOT NULL,
                PostedBy INT NOT NULL,
                Title VARCHAR(200) NOT NULL,
                Description TEXT,
                DateAvailable DATE,
                Status ENUM('Open', 'Closed') DEFAULT 'Open',
                CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (ApartmentID) REFERENCES apartments(ApartmentID) ON DELETE CASCADE,
                FOREIGN KEY (PostedBy) REFERENCES users(UserID) ON DELETE CASCADE
            )
        `);

        await db.query(`
            CREATE TABLE IF NOT EXISTS vacancy_log_images (
                ImageID INT AUTO_INCREMENT PRIMARY KEY,
                LogID INT NOT NULL,
                ImagePath VARCHAR(255) NOT NULL,
                CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (LogID) REFERENCES vacancy_logs(LogID) ON DELETE CASCADE
            )
        `);

        // Backward-compatible migration for environments where tables already exist.
        try {
            await db.query('ALTER TABLE vacancy_logs ADD COLUMN Status ENUM("Open", "Closed") DEFAULT "Open"');
        } catch (error) {
            if (error.code !== 'ER_DUP_FIELDNAME') {
                throw error;
            }
        }
    }

    static async create({ apartmentId, postedBy, title, description, dateAvailable, imagePaths = [], status = 'Open' }) {
        const connection = await db.getConnection();

        try {
            await connection.beginTransaction();

            const [result] = await connection.query(
                `
                    INSERT INTO vacancy_logs (ApartmentID, PostedBy, Title, Description, DateAvailable, Status)
                    VALUES (?, ?, ?, ?, ?, ?)
                `,
                [apartmentId, postedBy, title, description || null, dateAvailable || null, status]
            );

            const logId = result.insertId;

            for (const imagePath of imagePaths) {
                await connection.query(
                    'INSERT INTO vacancy_log_images (LogID, ImagePath) VALUES (?, ?)',
                    [logId, imagePath]
                );
            }

            await connection.commit();
            return logId;
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    static async getAll(limit = 50) {
        const [logs] = await db.query(
            `
                SELECT 
                    vl.LogID,
                    vl.ApartmentID,
                    vl.PostedBy,
                    vl.Title,
                    vl.Description,
                    vl.DateAvailable,
                    vl.Status,
                    vl.CreatedAt,
                    a.ApartmentNumber,
                    a.FloorNumber,
                    a.Bedrooms,
                    a.Bathrooms,
                    a.RentAmount,
                    a.Currency,
                    u.Name AS PostedByName
                FROM vacancy_logs vl
                JOIN apartments a ON vl.ApartmentID = a.ApartmentID
                JOIN users u ON vl.PostedBy = u.UserID
                ORDER BY vl.CreatedAt DESC
                LIMIT ?
            `,
            [limit]
        );

        if (!logs.length) {
            return [];
        }

        const logIds = logs.map((log) => log.LogID);
        const [images] = await db.query('SELECT ImageID, LogID, ImagePath FROM vacancy_log_images WHERE LogID IN (?) ORDER BY ImageID ASC', [logIds]);

        const imagesByLogId = images.reduce((acc, image) => {
            if (!acc[image.LogID]) {
                acc[image.LogID] = [];
            }
            acc[image.LogID].push({
                imageId: image.ImageID,
                path: image.ImagePath
            });
            return acc;
        }, {});

        return logs.map((log) => ({
            ...log,
            images: imagesByLogId[log.LogID] || []
        }));
    }

    static async findById(logId) {
        const [rows] = await db.query(
            `
                SELECT 
                    vl.LogID,
                    vl.ApartmentID,
                    vl.PostedBy,
                    vl.Title,
                    vl.Description,
                    vl.DateAvailable,
                    vl.Status,
                    vl.CreatedAt,
                    a.ApartmentNumber,
                    a.FloorNumber,
                    a.Bedrooms,
                    a.Bathrooms,
                    a.RentAmount,
                    a.Currency,
                    u.Name AS PostedByName
                FROM vacancy_logs vl
                JOIN apartments a ON vl.ApartmentID = a.ApartmentID
                JOIN users u ON vl.PostedBy = u.UserID
                WHERE vl.LogID = ?
                LIMIT 1
            `,
            [logId]
        );

        if (!rows.length) {
            return null;
        }

        const log = rows[0];
        const [images] = await db.query(
            'SELECT ImageID, LogID, ImagePath FROM vacancy_log_images WHERE LogID = ? ORDER BY ImageID ASC',
            [logId]
        );

        return {
            ...log,
            images: images.map((image) => ({
                imageId: image.ImageID,
                path: image.ImagePath
            }))
        };
    }

    static async update(logId, { apartmentId, title, description, dateAvailable, status }) {
        await db.query(
            `
                UPDATE vacancy_logs
                SET ApartmentID = ?, Title = ?, Description = ?, DateAvailable = ?, Status = ?
                WHERE LogID = ?
            `,
            [apartmentId, title, description || null, dateAvailable || null, status || 'Open', logId]
        );
    }

    static async addImages(logId, imagePaths = []) {
        if (!imagePaths.length) {
            return;
        }

        for (const imagePath of imagePaths) {
            await db.query('INSERT INTO vacancy_log_images (LogID, ImagePath) VALUES (?, ?)', [logId, imagePath]);
        }
    }

    static async deleteImage(imageId) {
        const [rows] = await db.query('SELECT ImageID, LogID, ImagePath FROM vacancy_log_images WHERE ImageID = ? LIMIT 1', [imageId]);
        if (!rows.length) {
            return null;
        }

        await db.query('DELETE FROM vacancy_log_images WHERE ImageID = ?', [imageId]);
        return rows[0];
    }

    static async setStatus(logId, status) {
        await db.query('UPDATE vacancy_logs SET Status = ? WHERE LogID = ?', [status, logId]);
    }

    static async delete(logId) {
        const [images] = await db.query('SELECT ImagePath FROM vacancy_log_images WHERE LogID = ?', [logId]);
        await db.query('DELETE FROM vacancy_logs WHERE LogID = ?', [logId]);
        return images.map((item) => item.ImagePath);
    }
}

module.exports = VacancyLog;
