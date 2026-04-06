const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/auth');
const Apartment = require('../models/Apartment');
const Tenant = require('../models/Tenant');
const Payment = require('../models/Payment');
const Complaint = require('../models/Complaint');
const Announcement = require('../models/Announcement');
const Emergency = require('../models/Emergency');
const EmergencyAlertService = require('../services/EmergencyAlertService');

// Dashboard route
router.get('/', isAuthenticated, async (req, res) => {
    try {
        const user = req.session.user;

        if (user.role === 'agent') {
            return res.redirect('/vacancies/browse');
        }

        let dashboardData = {};
        
        if (user.role === 'landlord' || user.role === 'caretaker') {
            // Get statistics for landlord/caretaker
            const [
                apartmentStats,
                paymentStats,
                complaintStats,
                tenants,
                recentAnnouncements,
                pendingPayments,
                pendingEmergencies,
                highPriorityEmergencies,
                duePayments,
                overduePayments,
                upcomingPayments
            ] = await Promise.all([
                Apartment.getStats(),
                Payment.getStats(),
                Complaint.getStats(),
                Tenant.getAll(),
                Announcement.getRecent(),
                Payment.getPending(),
                Emergency.getPending(5, 0),
                Emergency.getHighPriorityCount(),
                Payment.getAllDue(),
                Payment.getOverdue(),
                Payment.getUpcoming(30)
            ]);
            
            // Calculate critical emergencies (Fire at High, Medical at High)
            const criticalEmergencies = pendingEmergencies.reduce((count, emergency) => {
                const level = EmergencyAlertService.getEmergencyLevel(emergency.Category, emergency.Priority);
                return level === 'CRITICAL' ? count + 1 : count;
            }, 0);
            
            dashboardData = {
                apartmentStats,
                paymentStats,
                complaintStats,
                totalTenants: tenants.length,
                recentAnnouncements,
                pendingPayments: pendingPayments.slice(0, 5),
                pendingEmergencies: pendingEmergencies,
                highPriorityEmergencies: highPriorityEmergencies,
                criticalEmergencies: criticalEmergencies,
                duePayments,
                overduePayments,
                upcomingPayments
            };
        } else if (user.role === 'tenant') {
            // Get data for tenant
            const tenant = await Tenant.findByUserId(user.id);

            if (!tenant) {
                return res.render('dashboard', {
                    tenant: null,
                    payments: [],
                    complaints: [],
                    announcements: [],
                    myEmergencies: []
                });
            }

            const [payments, complaints, announcements, myEmergencies] = await Promise.all([
                Payment.findByTenant(tenant.TenantID),
                Complaint.findByTenant(tenant.TenantID),
                Announcement.getRecent(),
                Emergency.getByTenant(tenant.TenantID, 5, 0)
            ]);
            
            dashboardData = {
                tenant,
                payments: payments.slice(0, 5),
                complaints: complaints.slice(0, 5),
                announcements,
                myEmergencies: myEmergencies
            };
        }
        
        res.render('dashboard', { ...dashboardData });
    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).render('error', { 
            message: 'Error loading dashboard',
            user: req.session.user 
        });
    }
});

module.exports = router;
