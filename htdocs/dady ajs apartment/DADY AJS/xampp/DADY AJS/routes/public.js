const express = require('express');
const router = express.Router();
const Apartment = require('../models/Apartment');

router.get('/apartment-description', async (req, res) => {
    try {
        const apartments = await Apartment.getAll();
        const roomTypes = [...new Set(apartments.map((item) => item.ApartmentType).filter(Boolean))];

        res.render('public/apartment-description', {
            apartments,
            roomTypes
        });
    } catch (error) {
        console.error('Error loading apartment description:', error);
        res.status(500).render('error', {
            message: 'Unable to load apartment description at the moment',
            user: req.session?.user || null
        });
    }
});

module.exports = router;
