<?php
// Try multiple connection methods
$attempts = [
    ['host' => 'localhost', 'user' => '', 'password' => ''],
    ['host' => '127.0.0.1', 'user' => '', 'password' => ''],
    ['host' => 'localhost', 'user' => 'root', 'password' => 'root'],
    ['host' => 'localhost', 'user' => 'root', 'password' => 'xampp'],
];

foreach ($attempts as $config) {
    echo "Trying: user={$config['user']}, host={$config['host']}, password={$config['password']}\n";
    $mysqli = @new mysqli($config['host'], $config['user'], $config['password'], '', 3306);
    
    if (!$mysqli->connect_error) {
        echo "✅ CONNECTION SUCCESSFUL!\n";
        echo "Config: " . json_encode($config) . "\n";
        
        // Save working config
        file_put_contents(__DIR__ . '/.working-config.json', json_encode($config));
        
        exit(0);
    }
    echo "❌ Failed: " . $mysqli->connect_error . "\n\n";
}

echo "❌ Could not connect with any configuration\n";
exit(1);
?>
