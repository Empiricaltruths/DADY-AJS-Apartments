# DADY AJS - Apartment Management System
## Complete Installation & Setup Guide

---

## 📋 Prerequisites

Before you begin, ensure you have the following installed on your system:
1. **XAMPP** (with MySQL and Apache)
2. **Node.js** (v14 or higher)
3. **NPM** (comes with Node.js)

---

## 🚀 Installation Steps

### Step 1: Navigate to Project Directory
Open Command Prompt (CMD) and navigate to the project folder:
```bash
cd "d:\Xampp Folder\htdocs\xampp\DADY AJS"
```

### Step 2: Install Node.js Dependencies
Install all required packages:
```bash
npm install
```

This will install:
- Express.js (web framework)
- MySQL2 (database driver)
- EJS (template engine)
- Bcryptjs (password hashing)
- Express-session (session management)
- Body-parser (request parsing)
- And other dependencies

### Step 3: Setup Database

#### 3.1 Start XAMPP
- Open XAMPP Control Panel
- Start **Apache** and **MySQL** services

#### 3.2 Create Database
Option A - Using phpMyAdmin:
1. Open your browser and go to: `http://localhost/phpmyadmin`
2. Click on "SQL" tab
3. Copy the entire contents of `database/schema.sql`
4. Paste into the SQL editor
5. Click "Go" to execute

Option B - Using Command Line:
```bash
mysql -u root -p < database/schema.sql
```

### Step 4: Configure Environment Variables
The `.env` file is already created with default settings:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=apartment_management
PORT=3000
```

**Note:** If your MySQL has a password, update `DB_PASSWORD` in the `.env` file.

### Step 5: Start the Application
```bash
npm start
```

Or for development with auto-restart:
```bash
npm run dev
```

You should see:
```
==========================================
🏢 DADY AJS Apartment Management System
==========================================
✅ Server running on http://localhost:3000
✅ Database connected successfully
==========================================
```

### Step 6: Access the Application
Open your browser and navigate to:
```
http://localhost:3000
```

---

## 👤 Default Login Credentials

### Landlord (Full Access)
- **Email:** admin@dadyajs.com
- **Password:** admin123

### Caretaker
- **Email:** caretaker@dadyajs.com
- **Password:** care123

### Tenant
- **Email:** tenant@dadyajs.com
- **Password:** tenant123

### Agent
- **Email:** agent@dadyajs.com
- **Password:** agent123

---

## 📁 Project Structure

```
DADY AJS/
│
├── app.js                 # Main application file
├── package.json           # Project dependencies
├── .env                   # Environment variables
├── README.md             # Project documentation
│
├── database/
│   ├── db.js             # Database connection
│   └── schema.sql        # Database schema
│
├── models/               # Database models
│   ├── User.js
│   ├── Tenant.js
│   ├── Apartment.js
│   ├── Payment.js
│   ├── Policy.js
│   ├── Complaint.js
│   ├── Announcement.js
│   └── Parking.js
│
├── routes/               # Application routes
│   ├── auth.js
│   ├── dashboard.js
│   ├── tenants.js
│   ├── apartments.js
│   ├── payments.js
│   ├── policies.js
│   ├── complaints.js
│   ├── announcements.js
│   └── parking.js
│
├── middleware/
│   └── auth.js          # Authentication middleware
│
├── views/               # EJS templates
│   ├── login.ejs
│   ├── register.ejs
│   ├── dashboard.ejs
│   ├── error.ejs
│   ├── partials/
│   ├── tenants/
│   ├── apartments/
│   ├── payments/
│   ├── policies/
│   ├── complaints/
│   ├── announcements/
│   └── parking/
│
└── public/              # Static files
    ├── css/
    │   └── style.css
    └── js/
        └── main.js
```

---

## 🎯 System Features

### For Landlord/Caretaker:
✅ Manage Tenants
✅ Manage Apartments
✅ Approve/Reject Payments
✅ Create & Update Policies
✅ View Complaints & Respond
✅ Create Announcements
✅ Manage Parking Records

### For Tenants:
✅ View Profile & Apartment Details
✅ Make Payments (Annual Rent & Utilities)
✅ Submit Complaints
✅ View Announcements
✅ Register Parking (1 car only)
✅ Accept House Policies

### For Agents:
✅ View Available Vacancies
✅ Receive Vacancy Notifications

---

## 🔧 Troubleshooting

### Database Connection Error
**Problem:** "Database connection failed"
**Solution:**
1. Ensure MySQL is running in XAMPP
2. Check database credentials in `.env` file
3. Verify database exists in phpMyAdmin

### Port Already in Use
**Problem:** "Port 3000 is already in use"
**Solution:**
1. Change PORT in `.env` file (e.g., PORT=3001)
2. Or stop the process using port 3000

### Module Not Found Error
**Problem:** "Cannot find module..."
**Solution:**
```bash
npm install
```

### Password Hash Issue
The default passwords in `schema.sql` are hashed with bcrypt.
If you need to create new users manually, use this hash generator:
```javascript
const bcrypt = require('bcryptjs');
const hash = bcrypt.hashSync('yourpassword', 10);
console.log(hash);
```

---

## 📊 Database Tables

The system uses the following tables:
1. **users** - All system users
2. **tenants** - Tenant information
3. **agents** - Agent information
4. **apartments** - Apartment units
5. **payments** - Payment records
6. **utility_bills** - Monthly utility bills
7. **policies** - House policies
8. **tenant_policy_acceptance** - Policy acceptance tracking
9. **complaints** - Tenant complaints
10. **announcements** - System announcements
11. **parking_records** - Parking allocations
12. **vacancies** - Available apartments
13. **chat_messages** - Group chat (future feature)
14. **notifications** - System notifications

---

## 🎨 Customization

### Change Primary Color
Edit `public/css/style.css`:
```css
:root {
    --primary-color: #2c3e50;  /* Change this */
}
```

### Modify Application Name
Edit `.env`:
```
APP_NAME=Your Custom Name
```

---

## 📝 Testing Workflow

1. **Login as Landlord** (admin@dadyajs.com / admin123)
   - Add apartments
   - Create policy
   - Add tenants

2. **Login as Tenant** (tenant@dadyajs.com / tenant123)
   - Accept policy
   - View dashboard
   - Make payment
   - Submit complaint
   - Register car

3. **Login as Landlord**
   - Approve payment
   - Respond to complaint
   - Create announcement

---

## 🚨 Important Notes

1. **Policy Enforcement:** Tenants MUST accept the policy before accessing the system
2. **Parking Limit:** Each tenant can only register ONE car
3. **Annual Rent:** Rent is paid yearly in advance
4. **Password Security:** Passwords are encrypted using bcrypt
5. **Session Management:** Sessions expire after 24 hours

---

## 📱 System Requirements

- **Browser:** Chrome, Firefox, Edge (latest versions)
- **Node.js:** v14.0.0 or higher
- **MySQL:** 5.7 or higher
- **RAM:** Minimum 2GB
- **Storage:** ~100MB for application

---

## 🎓 For Academic Presentation

### Key Points to Highlight:
1. **Role-Based Access Control** (4 user types)
2. **Policy Enforcement System** (mandatory acceptance)
3. **Payment Management** (annual + monthly)
4. **Automated Notifications** (vacancies to agents)
5. **One-Car-Per-Tenant Constraint**
6. **Real-time Complaint Tracking**
7. **Secure Authentication** (bcrypt password hashing)
8. **Responsive Design** (Bootstrap 5)

### Demo Sequence:
1. Show different dashboards for each role
2. Demonstrate policy acceptance flow
3. Show payment approval process
4. Demonstrate complaint submission and resolution
5. Show parking registration with one-car limit
6. Display vacancy notification to agents

---

## 📞 Support & Contact

For issues or questions, refer to:
- Project README.md
- Database schema comments
- Code comments in source files

---

## 🎉 Congratulations!

Your DADY AJS Apartment Management System is now ready to use!

**Quick Start Checklist:**
- [x] Dependencies installed
- [x] Database created
- [x] Server running
- [x] Can access http://localhost:3000
- [x] Can login with default credentials

---

**Developed by: DADY AJS Team**
**Date: February 2026**
**Technology Stack: Node.js, Express, MySQL, EJS, Bootstrap 5**
