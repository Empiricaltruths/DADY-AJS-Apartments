const db = require('../database/db');

class Receipt {
    static schemaEnsured = false;

    static async ensureSchema() {
        if (Receipt.schemaEnsured) {
            return;
        }

        await db.query(`
            CREATE TABLE IF NOT EXISTS receipts (
                ReceiptID INT AUTO_INCREMENT PRIMARY KEY,
                PaymentID INT NOT NULL UNIQUE,
                IssueDate DATETIME DEFAULT CURRENT_TIMESTAMP,
                IssuedBy INT,
                CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (PaymentID) REFERENCES payments(PaymentID) ON DELETE CASCADE,
                FOREIGN KEY (IssuedBy) REFERENCES users(UserID) ON DELETE SET NULL
            )
        `);

        Receipt.schemaEnsured = true;
    }

    static async issueForPayment(paymentId, issuedBy = null) {
        await Receipt.ensureSchema();

        await db.query(
            `INSERT INTO receipts (PaymentID, IssuedBy)
             VALUES (?, ?)
             ON DUPLICATE KEY UPDATE
                 IssuedBy = COALESCE(VALUES(IssuedBy), IssuedBy),
                 IssueDate = IssueDate`,
            [paymentId, issuedBy]
        );

        return true;
    }
}

module.exports = Receipt;
