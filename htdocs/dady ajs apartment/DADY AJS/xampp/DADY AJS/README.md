# DADY AJS - House/Apartment Management System

## Overview
A comprehensive web-based application for managing rental apartments efficiently. The system manages tenants, rent payments, utility bills, vacancies, policies, and communication.

## Features
- Tenant registration and profile management
- Public apartment description before registration
- Policy acknowledgment enforcement
- Annual rent payment management
- Monthly utility bill tracking
- Vacancy and agent notification
- Tenant chat room
- Complaint management system
- Parking allocation (1 car per tenant)
- Visitor registration and verification workflow
- Refund request workflow (security deposit/utility overpayment)
- Three-level reminder system with reminder status tracking
- Announcement system

## Technology Stack
- **Frontend**: HTML, CSS, JavaScript, Bootstrap, EJS
- **Backend**: Node.js, Express.js
- **Database**: MySQL
- **Real-time**: Socket.io

## Installation

1. Install dependencies:
```bash
npm install
```

2. Configure database:
- Import `database/schema.sql` into MySQL
- Update `.env` file with your database credentials

3. Start the server:
```bash
npm start
```

4. Access the application:
```
http://localhost:3000
```

## Default Login Credentials
- **Landlord**: admin@dadyajs.com / admin123
- **Caretaker**: caretaker@dadyajs.com / care123
- **Tenant**: tenant@dadyajs.com / tenant123
- **Agent**: agent@dadyajs.com / agent123

## System Users
1. Landlord
2. Caretaker
3. Tenant
4. Agent

## Project Structure
```
apartment-system/
├── public/          # Static files (CSS, JS, images)
├── views/           # EJS templates
├── routes/          # Express routes
├── models/          # Database models
├── middleware/      # Custom middleware
├── database/        # Database schema
├── uploads/         # File uploads
└── app.js           # Main application file
```

## Author
DADY AJS Team - 2026
