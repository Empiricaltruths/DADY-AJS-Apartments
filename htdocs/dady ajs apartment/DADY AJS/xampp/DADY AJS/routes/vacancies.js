const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const router = express.Router();
const { isAuthenticated, hasRole } = require('../middleware/auth');
const Apartment = require('../models/Apartment');
const VacancyLog = require('../models/VacancyLog');
const VacancyNotification = require('../models/VacancyNotification');

const uploadDirectory = path.join(__dirname, '..', 'uploads', 'vacancies');
if (!fs.existsSync(uploadDirectory)) {
    fs.mkdirSync(uploadDirectory, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDirectory),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase();
        cb(null, `vacancy-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024, files: 6 },
    fileFilter: (req, file, cb) => {
        if (/^image\/(png|jpeg|jpg|webp)$/i.test(file.mimetype)) {
            return cb(null, true);
        }
        cb(new Error('Only image files are allowed')); 
    }
});

router.use(async (req, res, next) => {
    try {
        await VacancyLog.ensureTables();
        next();
    } catch (error) {
        console.error('Vacancy table init error:', error.message);
        req.session.error = 'Vacancy module is not ready';
        res.redirect('/dashboard');
    }
});

// GET /vacancies - management page for landlord/caretaker
router.get('/', isAuthenticated, async (req, res) => {
    try {
        if (req.session.user.role === 'tenant' || req.session.user.role === 'agent') {
            return res.redirect('/vacancies/browse');
        }

        const [apartments, vacancyLogs] = await Promise.all([
            Apartment.getVacant(),
            VacancyLog.getAll(100)
        ]);

        return res.render('vacancies/index', { apartments, vacancyLogs });
    } catch (error) {
        console.error('Vacancies index error:', error.message);
        req.session.error = 'Failed to load vacancies';
        return res.redirect('/dashboard');
    }
});

// POST /vacancies - create vacancy log
router.post('/', isAuthenticated, hasRole('landlord', 'caretaker'), upload.array('images', 6), async (req, res) => {
    try {
        const { apartmentId, title, description, dateAvailable } = req.body;

        if (!apartmentId || !title) {
            req.session.error = 'Apartment and title are required';
            return res.redirect('/vacancies');
        }

        const imagePaths = (req.files || []).map((file) => `/uploads/vacancies/${file.filename}`);

        await VacancyLog.create({
            apartmentId,
            postedBy: req.session.user.id,
            title,
            description,
            dateAvailable,
            imagePaths,
            status: 'Open'
        });

        try {
            await VacancyNotification.create(apartmentId);
        } catch (notifyError) {
            console.warn('Vacancy notification warning:', notifyError.message);
        }

        req.session.success = 'Vacancy listing posted successfully';
        return res.redirect('/vacancies');
    } catch (error) {
        console.error('Create vacancy error:', error.message);
        req.session.error = 'Failed to create vacancy listing';
        return res.redirect('/vacancies');
    }
});

// GET /vacancies/browse - public browse for authenticated users
router.get('/browse', isAuthenticated, async (req, res) => {
    try {
        const vacancyLogs = (await VacancyLog.getAll(100)).filter((item) => (item.Status || 'Open') === 'Open');
        return res.render('vacancies/browse', { vacancyLogs });
    } catch (error) {
        console.error('Vacancies browse error:', error.message);
        return res.status(500).send('Failed to load vacancies');
    }
});

// GET /vacancies/:id/edit
router.get('/:id/edit', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const [vacancyLog, apartments] = await Promise.all([
            VacancyLog.findById(req.params.id),
            Apartment.getAll()
        ]);

        if (!vacancyLog) {
            req.session.error = 'Vacancy listing not found';
            return res.redirect('/vacancies');
        }

        return res.render('vacancies/edit', { vacancyLog, apartments });
    } catch (error) {
        console.error('Vacancy edit load error:', error.message);
        req.session.error = 'Failed to load vacancy listing';
        return res.redirect('/vacancies');
    }
});

// POST /vacancies/:id/edit
router.post('/:id/edit', isAuthenticated, hasRole('landlord', 'caretaker'), upload.array('images', 6), async (req, res) => {
    try {
        const { apartmentId, title, description, dateAvailable, status } = req.body;

        await VacancyLog.update(req.params.id, {
            apartmentId,
            title,
            description,
            dateAvailable,
            status: status || 'Open'
        });

        const imagePaths = (req.files || []).map((file) => `/uploads/vacancies/${file.filename}`);
        await VacancyLog.addImages(req.params.id, imagePaths);

        req.session.success = 'Vacancy listing updated successfully';
        return res.redirect('/vacancies');
    } catch (error) {
        console.error('Vacancy update error:', error.message);
        req.session.error = 'Failed to update vacancy listing';
        return res.redirect(`/vacancies/${req.params.id}/edit`);
    }
});

// POST /vacancies/:id/status
router.post('/:id/status', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const nextStatus = req.body.status === 'Closed' ? 'Closed' : 'Open';
        await VacancyLog.setStatus(req.params.id, nextStatus);
        req.session.success = `Vacancy marked ${nextStatus}`;
        return res.redirect('/vacancies');
    } catch (error) {
        console.error('Vacancy status error:', error.message);
        req.session.error = 'Failed to update vacancy status';
        return res.redirect('/vacancies');
    }
});

// POST /vacancies/:id/delete
router.post('/:id/delete', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const imagePaths = await VacancyLog.delete(req.params.id);

        for (const imagePath of imagePaths) {
            const fullPath = path.join(__dirname, '..', imagePath.replace(/^\//, ''));
            if (fs.existsSync(fullPath)) {
                fs.unlinkSync(fullPath);
            }
        }

        req.session.success = 'Vacancy listing deleted successfully';
        return res.redirect('/vacancies');
    } catch (error) {
        console.error('Vacancy delete error:', error.message);
        req.session.error = 'Failed to delete vacancy listing';
        return res.redirect('/vacancies');
    }
});

// POST /vacancies/:id/images/:imageId/delete
router.post('/:id/images/:imageId/delete', isAuthenticated, hasRole('landlord', 'caretaker'), async (req, res) => {
    try {
        const deleted = await VacancyLog.deleteImage(req.params.imageId);

        if (deleted?.ImagePath) {
            const fullPath = path.join(__dirname, '..', deleted.ImagePath.replace(/^\//, ''));
            if (fs.existsSync(fullPath)) {
                fs.unlinkSync(fullPath);
            }
        }

        req.session.success = 'Vacancy image removed';
        return res.redirect(`/vacancies/${req.params.id}/edit`);
    } catch (error) {
        console.error('Vacancy image delete error:', error.message);
        req.session.error = 'Failed to delete vacancy image';
        return res.redirect(`/vacancies/${req.params.id}/edit`);
    }
});

// POST /vacancies/:id/interested
router.post('/:id/interested', isAuthenticated, hasRole('tenant', 'agent'), async (req, res) => {
    try {
        req.session.success = req.session.user.role === 'agent'
            ? 'Interest recorded. You can visit this vacancy anytime.'
            : 'Your interest has been recorded. Management will contact you soon.';
        return res.redirect('/vacancies/browse');
    } catch (error) {
        console.error('Vacancy interested error:', error.message);
        req.session.error = 'Failed to process your request';
        return res.redirect('/vacancies/browse');
    }
});

module.exports = router;