// Migration: Add Prospects and Visits tables for Agent workflow
require('dotenv').config();
const pool = require('./db');

async function migrate() {
    const connection = await pool.getConnection();
    
    try {
        console.log('Starting migration: Add Prospects and Visits tables...');
        
        // Create Prospects table (potential tenants contacted by agents)
        await connection.query(`
            CREATE TABLE IF NOT EXISTS Prospects (
                ProspectID INT AUTO_INCREMENT PRIMARY KEY,
                AgentID INT NOT NULL,
                FirstName VARCHAR(100) NOT NULL,
                LastName VARCHAR(100) NOT NULL,
                Email VARCHAR(255) NOT NULL,
                PhoneNumber VARCHAR(20) NOT NULL,
                InterestedApartmentType ENUM('2-Bedrooms', 'Single', 'Chamber and Hall', 'Fully Furnished') NULL,
                Budget DECIMAL(10, 2) NULL,
                Status ENUM('New', 'Contacted', 'Visiting', 'Applied', 'Approved', 'Rejected', 'Moved In') DEFAULT 'New',
                Notes TEXT NULL,
                DateContacted DATETIME DEFAULT CURRENT_TIMESTAMP,
                CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                UpdatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (AgentID) REFERENCES Users(UserID) ON DELETE CASCADE,
                INDEX idx_agent (AgentID),
                INDEX idx_status (Status)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        `);
        console.log('✓ Prospects table created');
        
        // Create Visits table (track apartment viewings)
        await connection.query(`
            CREATE TABLE IF NOT EXISTS Visits (
                VisitID INT AUTO_INCREMENT PRIMARY KEY,
                ProspectID INT NOT NULL,
                ApartmentID INT NOT NULL,
                AgentID INT NOT NULL,
                VisitDate DATETIME NOT NULL,
                Duration INT DEFAULT 30 COMMENT 'Duration in minutes',
                Status ENUM('Scheduled', 'Completed', 'Cancelled', 'No Show') DEFAULT 'Scheduled',
                ProspectFeedback TEXT NULL,
                AgentNotes TEXT NULL,
                InterestedLevel ENUM('High', 'Medium', 'Low', 'Not Interested') NULL,
                CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                UpdatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (ProspectID) REFERENCES Prospects(ProspectID) ON DELETE CASCADE,
                FOREIGN KEY (ApartmentID) REFERENCES Apartments(ApartmentID) ON DELETE CASCADE,
                FOREIGN KEY (AgentID) REFERENCES Users(UserID) ON DELETE CASCADE,
                INDEX idx_prospect (ProspectID),
                INDEX idx_apartment (ApartmentID),
                INDEX idx_visit_date (VisitDate),
                INDEX idx_status (Status)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        `);
        console.log('✓ Visits table created');
        
        // Create AgentCommissions table (track agent earnings)
        await connection.query(`
            CREATE TABLE IF NOT EXISTS AgentCommissions (
                CommissionID INT AUTO_INCREMENT PRIMARY KEY,
                AgentID INT NOT NULL,
                ProspectID INT NOT NULL,
                TenantID INT NOT NULL,
                ApartmentID INT NOT NULL,
                CommissionRate DECIMAL(5, 2) DEFAULT 10.00 COMMENT 'Percentage',
                CommissionAmount DECIMAL(10, 2) NOT NULL,
                Currency ENUM('USD', 'GHS') DEFAULT 'USD',
                Status ENUM('Pending', 'Paid', 'Cancelled') DEFAULT 'Pending',
                DateEarned DATETIME DEFAULT CURRENT_TIMESTAMP,
                DatePaid DATETIME NULL,
                PaymentReference VARCHAR(100) NULL,
                Notes TEXT NULL,
                CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (AgentID) REFERENCES Users(UserID) ON DELETE CASCADE,
                FOREIGN KEY (ProspectID) REFERENCES Prospects(ProspectID) ON DELETE CASCADE,
                FOREIGN KEY (TenantID) REFERENCES Tenants(TenantID) ON DELETE CASCADE,
                FOREIGN KEY (ApartmentID) REFERENCES Apartments(ApartmentID) ON DELETE CASCADE,
                INDEX idx_agent (AgentID),
                INDEX idx_status (Status)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        `);
        console.log('✓ AgentCommissions table created');
        
        // Create VacancyNotifications table (notify agents about vacancies)
        await connection.query(`
            CREATE TABLE IF NOT EXISTS VacancyNotifications (
                NotificationID INT AUTO_INCREMENT PRIMARY KEY,
                ApartmentID INT NOT NULL,
                AgentID INT NULL COMMENT 'NULL means all agents',
                Title VARCHAR(255) NOT NULL,
                Message TEXT NOT NULL,
                Status ENUM('Unread', 'Read', 'Archived') DEFAULT 'Unread',
                Priority ENUM('High', 'Normal', 'Low') DEFAULT 'Normal',
                DateSent DATETIME DEFAULT CURRENT_TIMESTAMP,
                DateRead DATETIME NULL,
                CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (ApartmentID) REFERENCES Apartments(ApartmentID) ON DELETE CASCADE,
                FOREIGN KEY (AgentID) REFERENCES Users(UserID) ON DELETE CASCADE,
                INDEX idx_agent (AgentID),
                INDEX idx_status (Status),
                INDEX idx_priority (Priority)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        `);
        console.log('✓ VacancyNotifications table created');
        
        console.log('\n✅ Migration completed successfully!');
        console.log('\nNew tables added:');
        console.log('  - Prospects (potential tenants)');
        console.log('  - Visits (apartment viewings)');
        console.log('  - AgentCommissions (track earnings)');
        console.log('  - VacancyNotifications (vacancy alerts)');
        
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        throw error;
    } finally {
        connection.release();
    }
}

// Run migration
migrate()
    .then(() => {
        console.log('\nMigration script completed.');
        process.exit(0);
    })
    .catch((error) => {
        console.error('Migration script failed:', error);
        process.exit(1);
    });
