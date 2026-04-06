-- DADY AJS Apartment Management System Database Schema

CREATE DATABASE IF NOT EXISTS apartment_management;
USE apartment_management;

-- Users Table (All system users)
CREATE TABLE users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('landlord', 'caretaker', 'tenant', 'agent') NOT NULL,
    phone_number VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);

-- Apartments Table
CREATE TABLE apartments (
    apartment_id INT PRIMARY KEY AUTO_INCREMENT,
    apartment_number VARCHAR(20) UNIQUE NOT NULL,
    floor_number INT NOT NULL,
    bedrooms INT DEFAULT 1,
    bathrooms INT DEFAULT 1,
    rent_amount DECIMAL(10, 2) NOT NULL,
    status ENUM('occupied', 'vacant', 'maintenance') DEFAULT 'vacant',
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tenants Table
CREATE TABLE tenants (
    tenant_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    apartment_id INT,
    move_in_date DATE,
    move_out_date DATE,
    rent_status ENUM('paid', 'pending', 'overdue') DEFAULT 'pending',
    policy_accepted BOOLEAN DEFAULT FALSE,
    policy_accepted_date TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (apartment_id) REFERENCES apartments(apartment_id) ON DELETE SET NULL
);

-- Agents Table
CREATE TABLE agents (
    agent_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    commission_rate DECIMAL(5, 2) DEFAULT 5.00,
    total_referrals INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Policies Table
CREATE TABLE policies (
    policy_id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    version INT DEFAULT 1,
    upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    created_by INT,
    FOREIGN KEY (created_by) REFERENCES users(user_id)
);

-- Tenant Policy Acceptance Table
CREATE TABLE tenant_policy_acceptance (
    acceptance_id INT PRIMARY KEY AUTO_INCREMENT,
    tenant_id INT NOT NULL,
    policy_id INT NOT NULL,
    accepted_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ip_address VARCHAR(45),
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE,
    FOREIGN KEY (policy_id) REFERENCES policies(policy_id) ON DELETE CASCADE,
    UNIQUE KEY unique_acceptance (tenant_id, policy_id)
);

-- Payments Table
CREATE TABLE payments (
    payment_id INT PRIMARY KEY AUTO_INCREMENT,
    tenant_id INT NOT NULL,
    payment_type ENUM('annual_rent', 'utility_bill', 'deposit', 'other') NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    payment_method VARCHAR(50),
    status ENUM('pending', 'completed', 'failed', 'refunded') DEFAULT 'pending',
    reference_number VARCHAR(100),
    period_start DATE,
    period_end DATE,
    notes TEXT,
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE
);

-- Utility Bills Table
CREATE TABLE utility_bills (
    bill_id INT PRIMARY KEY AUTO_INCREMENT,
    apartment_id INT NOT NULL,
    tenant_id INT,
    billing_month DATE NOT NULL,
    electricity_amount DECIMAL(10, 2) DEFAULT 0,
    water_amount DECIMAL(10, 2) DEFAULT 0,
    gas_amount DECIMAL(10, 2) DEFAULT 0,
    internet_amount DECIMAL(10, 2) DEFAULT 0,
    other_amount DECIMAL(10, 2) DEFAULT 0,
    total_amount DECIMAL(10, 2) GENERATED ALWAYS AS (
        electricity_amount + water_amount + gas_amount + internet_amount + other_amount
    ) STORED,
    due_date DATE NOT NULL,
    status ENUM('pending', 'paid', 'overdue') DEFAULT 'pending',
    payment_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (apartment_id) REFERENCES apartments(apartment_id),
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
    FOREIGN KEY (payment_id) REFERENCES payments(payment_id)
);

-- Vacancies Table
CREATE TABLE vacancies (
    vacancy_id INT PRIMARY KEY AUTO_INCREMENT,
    apartment_id INT NOT NULL,
    date_available DATE NOT NULL,
    notified_agents BOOLEAN DEFAULT FALSE,
    notification_date TIMESTAMP NULL,
    status ENUM('available', 'reserved', 'filled') DEFAULT 'available',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (apartment_id) REFERENCES apartments(apartment_id) ON DELETE CASCADE
);

-- Agent Notifications Table
CREATE TABLE agent_notifications (
    notification_id INT PRIMARY KEY AUTO_INCREMENT,
    vacancy_id INT NOT NULL,
    agent_id INT NOT NULL,
    sent_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    viewed BOOLEAN DEFAULT FALSE,
    viewed_date TIMESTAMP NULL,
    FOREIGN KEY (vacancy_id) REFERENCES vacancies(vacancy_id) ON DELETE CASCADE,
    FOREIGN KEY (agent_id) REFERENCES agents(agent_id) ON DELETE CASCADE
);

-- Parking Table
CREATE TABLE parking (
    parking_id INT PRIMARY KEY AUTO_INCREMENT,
    tenant_id INT NOT NULL,
    car_plate_number VARCHAR(20) NOT NULL,
    car_model VARCHAR(100),
    slot_number VARCHAR(10) NOT NULL,
    registered_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE,
    UNIQUE KEY one_car_per_tenant (tenant_id)
);

-- Announcements Table
CREATE TABLE announcements (
    announcement_id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    date_posted TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    posted_by INT NOT NULL,
    is_urgent BOOLEAN DEFAULT FALSE,
    expires_at TIMESTAMP NULL,
    FOREIGN KEY (posted_by) REFERENCES users(user_id)
);

-- Complaints Table
CREATE TABLE complaints (
    complaint_id INT PRIMARY KEY AUTO_INCREMENT,
    tenant_id INT NOT NULL,
    category VARCHAR(50),
    description TEXT NOT NULL,
    status ENUM('pending', 'in_progress', 'resolved', 'closed') DEFAULT 'pending',
    priority ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
    submitted_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_date TIMESTAMP NULL,
    resolved_by INT,
    resolution_notes TEXT,
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id) ON DELETE CASCADE,
    FOREIGN KEY (resolved_by) REFERENCES users(user_id)
);

-- Chat Messages Table
CREATE TABLE chat_messages (
    message_id INT PRIMARY KEY AUTO_INCREMENT,
    sender_id INT NOT NULL,
    message TEXT NOT NULL,
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_system_message BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (sender_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- System Settings Table
CREATE TABLE system_settings (
    setting_id INT PRIMARY KEY AUTO_INCREMENT,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    description TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert default admin user (password: admin123 - hashed with bcrypt)
INSERT INTO users (name, email, password, role, phone_number) VALUES
('System Admin', 'kumahyawemmanuel@gmail.com', '$2a$10$XQN.xXPT6Rz1Z5K9Y9gW6uX7Nv.C5nG8vT8/nq1P9c0f0qW1yT3J2', 'landlord', '1234567890');

-- Insert default policy
INSERT INTO policies (title, description, version, created_by) VALUES
('House Rules and Regulations', 
'1. Rent must be paid annually in advance.\n2. Monthly utility bills must be paid by the 5th of each month.\n3. Each tenant is allowed only ONE parking space.\n4. Quiet hours are from 10 PM to 7 AM.\n5. No unauthorized subletting.\n6. Maintain cleanliness in common areas.\n7. Report maintenance issues promptly.\n8. Guests must be registered at reception.\n9. Smoking is prohibited in indoor areas.\n10. Pet policy: Small pets allowed with prior approval.', 
1, 1);

-- Insert sample apartments
INSERT INTO apartments (apartment_number, floor_number, bedrooms, bathrooms, rent_amount, status) VALUES
('A101', 1, 2, 1, 500000.00, 'vacant'),
('A102', 1, 2, 1, 500000.00, 'vacant'),
('A201', 2, 3, 2, 750000.00, 'vacant'),
('A202', 2, 3, 2, 750000.00, 'vacant'),
('A301', 3, 4, 2, 1000000.00, 'vacant');

-- Insert system settings
INSERT INTO system_settings (setting_key, setting_value, description) VALUES
('system_name', 'DADY AJS Apartment Management', 'System name displayed on frontend'),
('annual_rent_reminder_days', '30', 'Days before rent expiry to send reminder'),
('utility_bill_due_day', '5', 'Day of month when utility bills are due'),
('max_parking_per_tenant', '1', 'Maximum parking slots per tenant'),
('complaint_auto_close_days', '30', 'Days after resolution to auto-close complaint');
