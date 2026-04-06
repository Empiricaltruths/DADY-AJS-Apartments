<?php
// DADY AJS Database Setup Script

$mysqli = new mysqli('127.0.0.1', 'root', '', '', 3306);

if ($mysqli->connect_error) {
    die('❌ Connection Error: ' . $mysqli->connect_error . "\n");
}

echo "✅ Connected to MySQL\n";

// Read schema file
$schema = file_get_contents(__DIR__ . '/database/schema.sql');

// Handle multi-query statements
$mysqli->multi_query($schema);

$queryCount = 0;
do {
    if ($result = $mysqli->store_result()) {
        $queryCount++;
        $result->free();
    }
    if ($mysqli->more_results()) {
        $queryCount++;
    }
} while ($mysqli->next_result());

if ($mysqli->error) {
    echo "❌ Error: " . $mysqli->error . "\n";
    exit(1);
} else {
    echo "✅ Database setup complete! Executed $queryCount queries\n";
    echo "📌 Server is ready to start. Run: npm start\n";
}

$mysqli->close();
?>
