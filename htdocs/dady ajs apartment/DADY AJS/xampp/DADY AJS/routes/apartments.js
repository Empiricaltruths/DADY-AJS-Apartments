const express = require('express');
const router = express.Router();
const { isAuthenticated, hasRole } = require('../middleware/auth');
const Apartment = require('../models/Apartment');
const Tenant = require('../models/Tenant');

// Get all apartments
router.get('/', isAuthenticated, async (req, res) => {
    try {
        const apartments = await Apartment.getAllWithTenants();
        res.render('apartments/index', { apartments });
    } catch (error) {
        console.error('Error fetching apartments:', error);
        req.session.error = 'Error loading apartments';
        res.redirect('/dashboard');
    }
});

// Add apartment page
router.get('/add', isAuthenticated, hasRole('landlord'), async (req, res) => {
    res.render('apartments/add', { error: null });
});

// Add apartment handler
router.post('/add', isAuthenticated, hasRole('landlord'), async (req, res) => {
    try {
        const { apartmentNumber, floorNumber, rentAmount, bedrooms, bathrooms, apartmentType, isFurnished, currency, description } = req.body;
        
        await Apartment.create({
            apartmentNumber,
            floorNumber,
            rentAmount,
            bedrooms,
            bathrooms,
            apartmentType,
            isFurnished: isFurnished === 'on' || isFurnished === true,
            currency,
            description
        });
        
        req.session.success = 'Apartment added successfully';
        res.redirect('/apartments');
    } catch (error) {
        console.error('Error adding apartment:', error);
        res.render('apartments/add', { error: 'Error adding apartment. Apartment number may already exist.' });
    }
});

// Edit apartment page
router.get('/edit/:id', isAuthenticated, hasRole('landlord'), async (req, res) => {
    try {
        const apartment = await Apartment.findById(req.params.id);
        
        if (!apartment) {
            req.session.error = 'Apartment not found';
            return res.redirect('/apartments');
        }
        
        res.render('apartments/edit', { apartment, error: null });
    } catch (error) {
        console.error('Error loading apartment:', error);
        req.session.error = 'Error loading apartment';
        res.redirect('/apartments');
    }
});

// Update apartment handler
router.post('/edit/:id', isAuthenticated, hasRole('landlord'), async (req, res) => {
    try {
        const { apartmentNumber, floorNumber, rentAmount, bedrooms, bathrooms, apartmentType, isFurnished, currency, description } = req.body;
        
        await Apartment.update(req.params.id, {
            apartmentNumber,
            floorNumber,
            rentAmount,
            bedrooms,
            bathrooms,
            apartmentType,
            isFurnished: isFurnished === 'on' || isFurnished === true,
            currency,
            description
        });
        
        req.session.success = 'Apartment updated successfully';
        res.redirect('/apartments');
    } catch (error) {
        console.error('Error updating apartment:', error);
        const apartment = await Apartment.findById(req.params.id);
        res.render('apartments/edit', { apartment, error: 'Error updating apartment' });
    }
});

// Delete apartment
router.post('/delete/:id', isAuthenticated, hasRole('landlord'), async (req, res) => {
    try {
        await Apartment.delete(req.params.id);
        req.session.success = 'Apartment deleted successfully';
        res.redirect('/apartments');
    } catch (error) {
        console.error('Error deleting apartment:', error);
        req.session.error = 'Error deleting apartment. It may be occupied.';
        res.redirect('/apartments');
    }
});

// Assignment page - assign apartment to tenant
router.get('/assign', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const tenants = await Tenant.getAll();
        const apartments = await Apartment.getVacant();
        res.render('apartments/assign', { tenants, apartments, error: null });
    } catch (error) {
        console.error('Error loading assignment page:', error);
        req.session.error = 'Error loading assignment page';
        res.redirect('/apartments');
    }
});

// Assign apartment handler
router.post('/assign', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const { tenantId, apartmentId, moveInDate } = req.body;
        
        if (!tenantId || !apartmentId || !moveInDate) {
            const tenants = await Tenant.getAll();
            const apartments = await Apartment.getVacant();
            return res.render('apartments/assign', { 
                tenants, 
                apartments, 
                error: 'Please fill all required fields' 
            });
        }
        
        await Tenant.assignApartment(tenantId, apartmentId, moveInDate);
        req.session.success = 'Apartment assigned successfully';
        res.redirect('/apartments');
    } catch (error) {
        console.error('Error assigning apartment:', error);
        const tenants = await Tenant.getAll();
        const apartments = await Apartment.getVacant();
        res.render('apartments/assign', { 
            tenants, 
            apartments, 
            error: 'Error assigning apartment' 
        });
    }
});

// Unassign apartment from tenant
router.post('/unassign/:tenantId', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        await Tenant.unassignApartment(req.params.tenantId);
        req.session.success = 'Apartment unassigned successfully';
        res.redirect('/apartments');
    } catch (error) {
        console.error('Error unassigning apartment:', error);
        req.session.error = 'Error unassigning apartment';
        res.redirect('/apartments');
    }
});

module.exports = router;
