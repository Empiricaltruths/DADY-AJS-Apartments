const express = require('express');
const router = express.Router();
const { isAuthenticated, hasRole } = require('../middleware/auth');
const Tenant = require('../models/Tenant');
const User = require('../models/User');
const Apartment = require('../models/Apartment');
const bcrypt = require('bcryptjs');

function mapApartmentsWithRentCoverage(apartments) {
    return (apartments || []).map((apartment) => {
        const paidUntil = apartment.RentPaidUntil ? new Date(apartment.RentPaidUntil) : null;
        const isRentCovered = !!paidUntil && paidUntil >= new Date(new Date().toDateString());

        return {
            ...apartment,
            RentCoverageLabel: isRentCovered ? paidUntil.toLocaleDateString('en-GB') : null,
            IsRentCovered: isRentCovered
        };
    });
}

// Get all tenants
router.get('/', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const tenants = await Tenant.getAll();
        res.render('tenants/index', { tenants });
    } catch (error) {
        console.error('Error fetching tenants:', error);
        req.session.error = 'Error loading tenants';
        res.redirect('/dashboard');
    }
});

// Add tenant page
router.get('/add', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const apartments = mapApartmentsWithRentCoverage(await Apartment.getVacant());
        res.render('tenants/add', { apartments, error: null });
    } catch (error) {
        console.error('Error loading add tenant page:', error);
        req.session.error = 'Error loading page';
        res.redirect('/tenants');
    }
});

// Add tenant handler
router.post('/add', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const { name, email, password, phoneNumber, apartmentId, idNumber, moveInDate } = req.body;
        
        // Check if email exists
        const existingUser = await User.findByEmail(email);
        if (existingUser) {
            const apartments = mapApartmentsWithRentCoverage(await Apartment.getVacant());
            return res.render('tenants/add', { 
                apartments, 
                error: 'Email already registered' 
            });
        }

        if (!idNumber || !String(idNumber).trim()) {
            const apartments = mapApartmentsWithRentCoverage(await Apartment.getVacant());
            return res.render('tenants/add', {
                apartments,
                error: 'ID Number is required'
            });
        }
        
        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Create user
        const userId = await User.create({
            name,
            email,
            password: hashedPassword,
            role: 'tenant',
            phoneNumber
        });
        
        // Create tenant
        await Tenant.create({
            userId,
            apartmentId,
            idNumber: idNumber || null,
            moveInDate
        });
        
        // Update apartment status
        if (apartmentId) {
            await Apartment.updateStatus(apartmentId, 'Occupied');
        }
        
        req.session.success = 'Tenant added successfully';
        res.redirect('/tenants');
    } catch (error) {
        console.error('Error adding tenant:', error);
        const apartments = mapApartmentsWithRentCoverage(await Apartment.getVacant());
        res.render('tenants/add', { 
            apartments, 
            error: 'Error adding tenant' 
        });
    }
});

// View tenant profile
router.get('/profile/:id', isAuthenticated, async (req, res) => {
    try {
        const tenant = await Tenant.findById(req.params.id);
        
        if (!tenant) {
            req.session.error = 'Tenant not found';
            return res.redirect('/tenants');
        }
        
        res.render('tenants/profile', { tenant });
    } catch (error) {
        console.error('Error loading tenant profile:', error);
        req.session.error = 'Error loading profile';
        res.redirect('/tenants');
    }
});

// Move out tenant
router.post('/:id/moveout', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const tenant = await Tenant.findById(req.params.id);
        
        if (tenant) {
            await Tenant.moveOut(req.params.id);
            
            // Update apartment status to vacant
            if (tenant.ApartmentID) {
                await Apartment.updateStatus(tenant.ApartmentID, 'Vacant');
            }
            
            req.session.success = 'Tenant moved out successfully';
        }
        
        res.redirect('/tenants');
    } catch (error) {
        console.error('Error moving out tenant:', error);
        req.session.error = 'Error processing move out';
        res.redirect('/tenants');
    }
});

module.exports = router;
