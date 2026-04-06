-- DADY AJS Apartment Management System Database Schema
-- Created: February 2026

DROP DATABASE IF EXISTS apartment_management;
CREATE DATABASE apartment_management;
USE apartment_management;

-- Users Table (All system users)
CREATE TABLE users (
    UserID INT AUTO_INCREMENT PRIMARY KEY,
    Name VARCHAR(100) NOT NULL,
    Email VARCHAR(100) UNIQUE NOT NULL,
    Password VARCHAR(255) NOT NULL,
    Role ENUM('landlord', 'caretaker', 'tenant', 'agent') NOT NULL,
    PhoneNumber VARCHAR(20),
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Apartments Table
CREATE TABLE apartments (
    ApartmentID INT AUTO_INCREMENT PRIMARY KEY,
    ApartmentNumber VARCHAR(20) UNIQUE NOT NULL,
    FloorNumber INT NOT NULL,
    Status ENUM('Occupied', 'Vacant', 'Maintenance') DEFAULT 'Vacant',
    RentAmount DECIMAL(10, 2) NOT NULL,
    Bedrooms INT DEFAULT 1,
    Bathrooms INT DEFAULT 1,
    ApartmentType ENUM('2-Bedrooms', 'Single', 'Chamber and Hall', 'Fully Furnished') DEFAULT '2-Bedrooms',
    IsFurnished BOOLEAN DEFAULT FALSE,
    Currency ENUM('GHS', 'USD') DEFAULT 'GHS',
    Description TEXT,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tenants Table
CREATE TABLE tenants (
    TenantID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT NOT NULL,
    ApartmentID INT,
    IDNumber VARCHAR(50),
    MoveInDate DATE,
    MoveOutDate DATE,
    RentStatus ENUM('Paid', 'Pending', 'Overdue') DEFAULT 'Pending',
    PolicyAccepted BOOLEAN DEFAULT FALSE,
    PolicyAcceptedDate DATETIME,
    IsActive BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (UserID) REFERENCES users(UserID) ON DELETE CASCADE,
    FOREIGN KEY (ApartmentID) REFERENCES apartments(ApartmentID) ON DELETE SET NULL
);

-- Agents Table
CREATE TABLE agents (
    AgentID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT NOT NULL,
    CommissionRate DECIMAL(5, 2) DEFAULT 10.00,
    TotalTenantsReferred INT DEFAULT 0,
    IsActive BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (UserID) REFERENCES users(UserID) ON DELETE CASCADE
);

-- Policies Table
CREATE TABLE policies (
    PolicyID INT AUTO_INCREMENT PRIMARY KEY,
    Title VARCHAR(200) NOT NULL,
    Description TEXT NOT NULL,
    Version VARCHAR(20) DEFAULT '1.0',
    UploadDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    IsActive BOOLEAN DEFAULT TRUE,
    UploadedBy INT,
    FOREIGN KEY (UploadedBy) REFERENCES users(UserID)
);

-- Tenant Policy Acceptance Table
CREATE TABLE tenant_policy_acceptance (
    AcceptanceID INT AUTO_INCREMENT PRIMARY KEY,
    TenantID INT NOT NULL,
    PolicyID INT NOT NULL,
    AcceptedDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    IPAddress VARCHAR(45),
    FOREIGN KEY (TenantID) REFERENCES tenants(TenantID) ON DELETE CASCADE,
    FOREIGN KEY (PolicyID) REFERENCES policies(PolicyID) ON DELETE CASCADE
);

-- Payments Table
CREATE TABLE payments (
    PaymentID INT AUTO_INCREMENT PRIMARY KEY,
    TenantID INT NOT NULL,
    AgentID INT,
    Amount DECIMAL(10, 2) NOT NULL,
    PayerPhone VARCHAR(20),
    PaymentType ENUM('Annual Rent', 'Utility', 'Deposit', 'Other') NOT NULL,
    PaymentDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    DueDate DATE,
    PaymentMethod ENUM('Cash', 'Bank Transfer', 'Card', 'MTN Mobile Money', 'Telecel Cash') DEFAULT 'Cash',
    Status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending',
    ReferenceNumber VARCHAR(100),
    ApprovedBy INT,
    Currency ENUM('GHS', 'USD') DEFAULT 'GHS',
    BillingMonth DATE,
    Notes TEXT,
    FOREIGN KEY (TenantID) REFERENCES tenants(TenantID) ON DELETE CASCADE,
    FOREIGN KEY (AgentID) REFERENCES users(UserID) ON DELETE SET NULL,
    FOREIGN KEY (ApprovedBy) REFERENCES users(UserID)
);

-- Utility Bills Table
CREATE TABLE utility_bills (
    BillID INT AUTO_INCREMENT PRIMARY KEY,
    TenantID INT NOT NULL,
    BillingMonth DATE NOT NULL,
    ElectricityAmount DECIMAL(10, 2) DEFAULT 0.00,
    WaterAmount DECIMAL(10, 2) DEFAULT 0.00,
    GarbageAmount DECIMAL(10, 2) DEFAULT 0.00,
    InternetAmount DECIMAL(10, 2) DEFAULT 0.00,
    TotalAmount DECIMAL(10, 2) NOT NULL,
    Status ENUM('Pending', 'Paid', 'Overdue') DEFAULT 'Pending',
    DueDate DATE,
    PaidDate DATETIME,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (TenantID) REFERENCES tenants(TenantID) ON DELETE CASCADE
);

-- Vacancies Table
CREATE TABLE vacancies (
    VacancyID INT AUTO_INCREMENT PRIMARY KEY,
    ApartmentID INT NOT NULL,
    DateAvailable DATE NOT NULL,
    NotifiedAgents BOOLEAN DEFAULT FALSE,
    NotificationDate DATETIME,
    Status ENUM('Available', 'Filled') DEFAULT 'Available',
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ApartmentID) REFERENCES apartments(ApartmentID) ON DELETE CASCADE
);

-- Parking Records Table
CREATE TABLE parking_records (
    ParkingID INT AUTO_INCREMENT PRIMARY KEY,
    TenantID INT NOT NULL,
    CarPlateNumber VARCHAR(20) UNIQUE NOT NULL,
    SlotNumber VARCHAR(10) NOT NULL,
    RegisteredDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    IsActive BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (TenantID) REFERENCES tenants(TenantID) ON DELETE CASCADE,
    CONSTRAINT one_car_per_tenant UNIQUE (TenantID)
);

-- Visitor Registrations Table
CREATE TABLE visitor_registrations (
    VisitorID INT AUTO_INCREMENT PRIMARY KEY,
    TenantID INT NOT NULL,
    VisitorName VARCHAR(120) NOT NULL,
    PhoneNumber VARCHAR(30) NOT NULL,
    VisitDate DATE NOT NULL,
    RoomNumber VARCHAR(30),
    Status ENUM('Registered', 'Verified', 'Completed', 'Cancelled') DEFAULT 'Registered',
    Notes TEXT,
    VerifiedBy INT,
    VerifiedAt DATETIME,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (TenantID) REFERENCES tenants(TenantID) ON DELETE CASCADE,
    FOREIGN KEY (VerifiedBy) REFERENCES users(UserID) ON DELETE SET NULL
);

-- Refund Requests Table
CREATE TABLE refund_requests (
    RefundID INT AUTO_INCREMENT PRIMARY KEY,
    TenantID INT NOT NULL,
    RefundType ENUM('Security Deposit', 'Overpaid Utility Bill', 'Other') NOT NULL,
    Amount DECIMAL(10, 2) NOT NULL,
    Reason TEXT NOT NULL,
    Status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending',
    RequestedDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    ReviewedBy INT,
    ReviewedDate DATETIME,
    ReviewNote TEXT,
    FOREIGN KEY (TenantID) REFERENCES tenants(TenantID) ON DELETE CASCADE,
    FOREIGN KEY (ReviewedBy) REFERENCES users(UserID) ON DELETE SET NULL
);

-- Rent Reminder Tracking Table
CREATE TABLE rent_reminders (
    ReminderID INT AUTO_INCREMENT PRIMARY KEY,
    TenantID INT NOT NULL,
    ReminderType ENUM('2 Month Reminder', '1 Month Reminder', 'Renewal Alert') NOT NULL,
    ReminderStatus ENUM('Sent', 'Active', 'Pending') NOT NULL,
    RentExpiryDate DATE NOT NULL,
    Message VARCHAR(255) NOT NULL,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    CreatedBy INT,
    FOREIGN KEY (TenantID) REFERENCES tenants(TenantID) ON DELETE CASCADE,
    FOREIGN KEY (CreatedBy) REFERENCES users(UserID) ON DELETE SET NULL,
    UNIQUE KEY uniq_reminder (TenantID, ReminderType, RentExpiryDate)
);

-- Announcements Table
CREATE TABLE announcements (
    AnnouncementID INT AUTO_INCREMENT PRIMARY KEY,
    Title VARCHAR(200) NOT NULL,
    Message TEXT NOT NULL,
    DatePosted DATETIME DEFAULT CURRENT_TIMESTAMP,
    PostedBy INT NOT NULL,
    Priority ENUM('Low', 'Medium', 'High', 'Urgent') DEFAULT 'Medium',
    IsActive BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (PostedBy) REFERENCES users(UserID)
);

-- Complaints Table
CREATE TABLE complaints (
    ComplaintID INT AUTO_INCREMENT PRIMARY KEY,
    TenantID INT NOT NULL,
    Category ENUM('Maintenance', 'Noise', 'Security', 'Billing', 'Other') DEFAULT 'Other',
    Description TEXT NOT NULL,
    Status ENUM('Pending', 'In Progress', 'Resolved', 'Closed') DEFAULT 'Pending',
    Priority ENUM('Low', 'Medium', 'High') DEFAULT 'Medium',
    SubmittedDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    ResolvedDate DATETIME,
    ResolvedBy INT,
    Response TEXT,
    FOREIGN KEY (TenantID) REFERENCES tenants(TenantID) ON DELETE CASCADE,
    FOREIGN KEY (ResolvedBy) REFERENCES users(UserID)
);

-- Emergencies Table
CREATE TABLE emergencies (
    EmergencyID INT AUTO_INCREMENT PRIMARY KEY,
    TenantID INT NOT NULL,
    ApartmentID INT NOT NULL,
    Category ENUM('Fire', 'Electrical Fault', 'Water Leakage', 'Security Issue', 'Medical Emergency') NOT NULL,
    Description TEXT NOT NULL,
    Priority ENUM('Low', 'Medium', 'High') DEFAULT 'High',
    Status ENUM('Pending', 'In Progress', 'Resolved') DEFAULT 'Pending',
    ImagePath VARCHAR(255),
    ReportedDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    ResolvedDate DATETIME,
    ResolvedBy INT,
    Response TEXT,
    FOREIGN KEY (TenantID) REFERENCES tenants(TenantID) ON DELETE CASCADE,
    FOREIGN KEY (ApartmentID) REFERENCES apartments(ApartmentID) ON DELETE CASCADE,
    FOREIGN KEY (ResolvedBy) REFERENCES users(UserID)
);

-- Emergency Logs Table (Audit trail)
CREATE TABLE emergency_logs (
    LogID INT AUTO_INCREMENT PRIMARY KEY,
    EmergencyID INT NOT NULL,
    Action VARCHAR(100),
    Details JSON,
    LoggedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (EmergencyID) REFERENCES emergencies(EmergencyID) ON DELETE CASCADE
);

-- Chat Messages Table (For Group Chat)
CREATE TABLE chat_messages (
    MessageID INT AUTO_INCREMENT PRIMARY KEY,
    SenderID INT NOT NULL,
    Message TEXT NOT NULL,
    SentAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    IsDeleted BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (SenderID) REFERENCES users(UserID)
);

-- Notifications Table
CREATE TABLE notifications (
    NotificationID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT NOT NULL,
    UtilityBillID INT,
    Title VARCHAR(200) NOT NULL,
    Message TEXT NOT NULL,
    Type ENUM('Info', 'Warning', 'Success', 'Error') DEFAULT 'Info',
    IsRead BOOLEAN DEFAULT FALSE,
    DateSent DATETIME DEFAULT CURRENT_TIMESTAMP,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (UserID) REFERENCES users(UserID) ON DELETE CASCADE,
    FOREIGN KEY (UtilityBillID) REFERENCES utility_bills(BillID) ON DELETE SET NULL
);

-- Receipts Table
CREATE TABLE receipts (
    ReceiptID INT AUTO_INCREMENT PRIMARY KEY,
    PaymentID INT NOT NULL UNIQUE,
    IssueDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    IssuedBy INT,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (PaymentID) REFERENCES payments(PaymentID) ON DELETE CASCADE,
    FOREIGN KEY (IssuedBy) REFERENCES users(UserID) ON DELETE SET NULL
);

-- Insert Default Admin User (Landlord)
INSERT INTO users (Name, Email, Password, Role, PhoneNumber) VALUES
('Admin Landlord', 'kumahyawemmanuel@gmail.com', '$2a$10$xQHKvXZ8pZ5kN8OKGDzU9OqKJdP5gYVqV8X0J3bqRZ5J5sN0w0w0w', 'landlord', '+1234567890'),
('Caretaker John', 'caretaker@dadyajs.com', '$2a$10$xQHKvXZ8pZ5kN8OKGDzU9OqKJdP5gYVqV8X0J3bqRZ5J5sN0w0w0w', 'caretaker', '+1234567891'),
('Agent Mary', 'agent@dadyajs.com', '$2a$10$xQHKvXZ8pZ5kN8OKGDzU9OqKJdP5gYVqV8X0J3bqRZ5J5sN0w0w0w', 'agent', '+1234567892'),
('Tenant Mike', 'tenant@dadyajs.com', '$2a$10$xQHKvXZ8pZ5kN8OKGDzU9OqKJdP5gYVqV8X0J3bqRZ5J5sN0w0w0w', 'tenant', '+1234567893');

-- Insert Sample Apartments
INSERT INTO apartments (ApartmentNumber, FloorNumber, Status, RentAmount, Bedrooms, Bathrooms, Description) VALUES
('A101', 1, 'Vacant', 12000.00, 2, 1, 'Spacious 2-bedroom apartment on ground floor'),
('A102', 1, 'Vacant', 10000.00, 1, 1, 'Cozy 1-bedroom apartment'),
('A201', 2, 'Vacant', 15000.00, 3, 2, 'Luxury 3-bedroom apartment with balcony'),
('A202', 2, 'Vacant', 12000.00, 2, 1, '2-bedroom apartment with great view'),
('A301', 3, 'Vacant', 18000.00, 3, 2, 'Premium 3-bedroom penthouse');

-- Insert Test Tenant (Link user to apartment)
INSERT INTO tenants (UserID, ApartmentID, MoveInDate, RentStatus, PolicyAccepted) VALUES
(4, 1, '2026-01-01', 'Paid', TRUE);

-- Insert Default Policy
INSERT INTO policies (Title, Description, Version, UploadedBy) VALUES
('House Rules and Regulations', 
'1. Rent must be paid annually in advance.\n2. Utility bills must be paid monthly by the 5th.\n3. Only one car per tenant is allowed.\n4. No loud noise after 10 PM.\n5. No subletting without permission.\n6. Maintain cleanliness in common areas.\n7. Report maintenance issues immediately.\n8. Respect other tenants privacy.\n9. Follow parking regulations.\n10. Violation may result in eviction.',
'1.0', 1);

-- Insert Agent Record
INSERT INTO agents (UserID, CommissionRate) VALUES (3, 10.00);

-- Sample Announcement
INSERT INTO announcements (Title, Message, PostedBy, Priority) VALUES
('Welcome to DADY AJS Apartments', 'We are pleased to have you as part of our community. Please ensure you read and accept our house policies.', 1, 'High');
