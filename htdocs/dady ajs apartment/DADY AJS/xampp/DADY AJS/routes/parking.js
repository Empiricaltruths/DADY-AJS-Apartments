const express = require('express');
const router = express.Router();
const { isAuthenticated, hasRole } = require('../middleware/auth');
const Parking = require('../models/Parking');
const Tenant = require('../models/Tenant');

// Get all parking records
router.get('/', isAuthenticated, async (req, res) => {
    try {
        let parkingRecords;
        
        if (req.session.user.role === 'tenant') {
            const tenant = await Tenant.findByUserId(req.session.user.id);
            const parking = await Parking.findByTenant(tenant.TenantID);
            parkingRecords = parking ? [parking] : [];
        } else {
            parkingRecords = await Parking.getAll();
        }
        
        const availableSlots = await Parking.getAvailableSlots();
        res.render('parking/index', { parkingRecords, availableSlots });
    } catch (error) {
        console.error('Error fetching parking records:', error);
        req.session.error = 'Error loading parking records';
        res.redirect('/dashboard');
    }
});

// Register car page
router.get('/register', isAuthenticated, hasRole('tenant'), async (req, res) => {
    try {
        const tenant = await Tenant.findByUserId(req.session.user.id);
        const existingParking = await Parking.findByTenant(tenant.TenantID);
        
        if (existingParking) {
            req.session.error = 'You already have a car registered. Only one car per tenant is allowed.';
            return res.redirect('/parking');
        }
        
        res.render('parking/register', { error: null });
    } catch (error) {
        console.error('Error loading registration page:', error);
        req.session.error = 'Error loading page';
        res.redirect('/parking');
    }
});

// Register car handler
router.post('/register', isAuthenticated, hasRole('tenant'), async (req, res) => {
    try {
        const { carPlateNumber, slotNumber } = req.body;
        const tenant = await Tenant.findByUserId(req.session.user.id);
        
        await Parking.register({
            tenantId: tenant.TenantID,
            carPlateNumber,
            slotNumber
        });
        
        req.session.success = 'Car registered successfully';
        res.redirect('/parking');
    } catch (error) {
        console.error('Error registering car:', error);
        res.render('parking/register', { 
            error: error.message || 'Error registering car' 
        });
    }
});

// Edit parking record page
router.get('/edit/:id', isAuthenticated, async (req, res) => {
    try {
        const parking = await require('../database/db').query(
            'SELECT * FROM parking_records WHERE ParkingID = ?',
            [req.params.id]
        );
        
        if (!parking[0][0]) {
            req.session.error = 'Parking record not found';
            return res.redirect('/parking');
        }
        
        res.render('parking/edit', { parking: parking[0][0], error: null });
    } catch (error) {
        console.error('Error loading parking record:', error);
        req.session.error = 'Error loading record';
        res.redirect('/parking');
    }
});

// Update parking record
router.post('/edit/:id', isAuthenticated, async (req, res) => {
    try {
        const { carPlateNumber, slotNumber } = req.body;
        await Parking.update(req.params.id, carPlateNumber, slotNumber);
        
        req.session.success = 'Parking record updated successfully';
        res.redirect('/parking');
    } catch (error) {
        console.error('Error updating parking record:', error);
        req.session.error = 'Error updating record';
        res.redirect('/parking');
    }
});

// Remove parking record
router.post('/remove/:id', isAuthenticated, hasRole('landlord', 'caretaker', 'tenant'), async (req, res) => {
    try {
        await Parking.remove(req.params.id);
        req.session.success = 'Parking record removed successfully';
        res.redirect('/parking');
    } catch (error) {
        console.error('Error removing parking record:', error);
        req.session.error = 'Error removing record';
        res.redirect('/parking');
    }
});

module.exports = router;
