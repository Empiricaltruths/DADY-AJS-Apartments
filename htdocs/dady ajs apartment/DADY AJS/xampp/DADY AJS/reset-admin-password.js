const mysql = require('mysql2');

const connection = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'apartment_management'
});

connection.connect((err) => {
    if (err) {
        console.error('Connection error:', err.message);
        process.exit(1);
    }
    
    const newHash = '$2a$10$7JyzXGKWcgUaf1Eb8z2bh.T2MNM/qNLhX3UdDKmGUZHtxL9PVpPrO';
    const email = 'kumahyawemmanuel@gmail.com';
    
    connection.query(
        'UPDATE users SET Password = ? WHERE Email = ?',
        [newHash, email],
        (err, result) => {
            if (err) {
                console.error('Update error:', err.message);
            } else {
                console.log('✅ Admin password updated successfully');
                console.log('Email: kumahyawemmanuel@gmail.com');
                console.log('Password: admin123');
                console.log('Rows affected:', result.affectedRows);
            }
            connection.end();
            process.exit(0);
        }
    );
});
