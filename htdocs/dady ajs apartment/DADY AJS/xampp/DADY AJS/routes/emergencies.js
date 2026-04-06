const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();

const Emergency = require('../models/Emergency');
const Tenant = require('../models/Tenant');
const User = require('../models/User');
const EmergencyAlertService = require('../services/EmergencyAlertService');
const emergencyContactConfig = require('../config/emergencyContacts');

function normalizePhone(value) {
    return String(value || '').trim();
}

// Configure multer for image uploads
const uploadDir = path.join(__dirname, '../uploads/emergencies');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => {
            cb(null, uploadDir);
        },
        filename: (req, file, cb) => {
            const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
            cb(null, 'emergency-' + uniqueSuffix + path.extname(file.originalname));
        }
    }),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        if (extname && mimetype) {
            return cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only image files are allowed.'));
        }
    }
});

// Get all emergencies (landlord/caretaker only)
router.get('/', async (req, res) => {
    try {
        if (!req.session.user || (req.session.user.role !== 'landlord' && req.session.user.role !== 'caretaker')) {
            return res.status(403).render('error', {
                message: 'Access denied',
                user: req.session.user
            });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = 10;
        const offset = (page - 1) * limit;

        const emergencies = await Emergency.getAll(limit, offset);
        
        res.render('emergencies/list', {
            emergencies: emergencies,
            page: page,
            limit: limit,
            user: req.session.user
        });
    } catch (error) {
        console.error('Error fetching emergencies:', error);
        res.status(500).render('error', {
            message: 'Error fetching emergencies',
            user: req.session.user
        });
    }
});

// Emergency contact settings page (landlord/caretaker only)
router.get('/settings', async (req, res) => {
    try {
        if (!req.session.user || (req.session.user.role !== 'landlord' && req.session.user.role !== 'caretaker')) {
            return res.status(403).render('error', {
                message: 'Access denied',
                user: req.session.user
            });
        }

        const state = emergencyContactConfig.getState();
        const firePhone = (state.servicesByCategory.Fire && state.servicesByCategory.Fire[0] && state.servicesByCategory.Fire[0].phone) || '';
        const waterLinks = state.servicesByCategory['Water Leakage'] || [];
        const plumberPhone = (waterLinks.find(item => item.name.includes('Plumber')) || {}).phone || '';
        const caretakerPhone = (waterLinks.find(item => item.name.includes('Caretaker')) || {}).phone || '';

        res.render('emergencies/settings', {
            user: req.session.user,
            firePhone,
            plumberPhone,
            caretakerPhone,
            futureNotes: state.futureRequirements.notes || '',
            success: req.query.success || null,
            error: null
        });
    } catch (error) {
        console.error('Error loading emergency settings:', error);
        res.status(500).render('error', {
            message: 'Error loading emergency settings',
            user: req.session.user
        });
    }
});

// Update emergency contacts settings (landlord/caretaker only)
router.post('/settings', async (req, res) => {
    try {
        if (!req.session.user || (req.session.user.role !== 'landlord' && req.session.user.role !== 'caretaker')) {
            return res.status(403).render('error', {
                message: 'Access denied',
                user: req.session.user
            });
        }

        const firePhone = normalizePhone(req.body.firePhone);
        const plumberPhone = normalizePhone(req.body.plumberPhone);
        const caretakerPhone = normalizePhone(req.body.caretakerPhone);
        const futureNotes = String(req.body.futureNotes || '').trim();

        if (!firePhone || !plumberPhone || !caretakerPhone) {
            return res.status(400).render('emergencies/settings', {
                user: req.session.user,
                firePhone,
                plumberPhone,
                caretakerPhone,
                futureNotes,
                success: null,
                error: 'Fire, Plumber, and Caretaker contacts are required.'
            });
        }

        emergencyContactConfig.updatePrimaryContacts({
            firePhone,
            plumberPhone,
            caretakerPhone,
            futureNotes
        });

        res.redirect('/emergencies/settings?success=Emergency contacts updated successfully');
    } catch (error) {
        console.error('Error updating emergency settings:', error);
        res.status(500).render('emergencies/settings', {
            user: req.session.user,
            firePhone: normalizePhone(req.body.firePhone),
            plumberPhone: normalizePhone(req.body.plumberPhone),
            caretakerPhone: normalizePhone(req.body.caretakerPhone),
            futureNotes: String(req.body.futureNotes || '').trim(),
            success: null,
            error: 'Error updating emergency contacts'
        });
    }
});

// Get emergency details
router.get('/:id', async (req, res) => {
    try {
        const emergency = await Emergency.findById(req.params.id);
        
        if (!emergency) {
            return res.status(404).render('error', {
                message: 'Emergency not found',
                user: req.session.user
            });
        }

        // Check access: tenant can see own emergencies, landlord/caretaker can see all
        if (req.session.user.role === 'tenant') {
            const tenant = await Tenant.findByUserId(req.session.user.id);
            if (tenant.TenantID !== emergency.TenantID) {
                return res.status(403).render('error', {
                    message: 'Access denied',
                    user: req.session.user
                });
            }
        } else if (req.session.user.role !== 'landlord' && req.session.user.role !== 'caretaker') {
            return res.status(403).render('error', {
                message: 'Access denied',
                user: req.session.user
            });
        }

        res.render('emergencies/detail', {
            emergency: emergency,
            user: req.session.user,
            emergencyContactConfig
        });
    } catch (error) {
        console.error('Error fetching emergency:', error);
        res.status(500).render('error', {
            message: 'Error fetching emergency details',
            user: req.session.user
        });
    }
});

// Show report emergency form
router.get('/new/form', async (req, res) => {
    try {
        if (req.session.user.role !== 'tenant') {
            return res.status(403).render('error', {
                message: 'Only tenants can report emergencies',
                user: req.session.user
            });
        }

        const tenant = await Tenant.findByUserId(req.session.user.id);
        res.render('emergencies/report', {
            tenant: tenant,
            user: req.session.user,
            emergencyContactConfig
        });
    } catch (error) {
        console.error('Error loading report form:', error);
        res.status(500).render('error', {
            message: 'Error loading emergency report form',
            user: req.session.user
        });
    }
});

// Create new emergency
router.post('/', upload.single('image'), async (req, res) => {
    try {
        if (req.session.user.role !== 'tenant') {
            return res.status(403).json({ 
                success: false, 
                message: 'Only tenants can report emergencies' 
            });
        }

        const { category, description, priority } = req.body;

        // Validate inputs
        if (!category || !description || !priority) {
            if (req.file) {
                fs.unlinkSync(req.file.path);
            }
            return res.status(400).json({ 
                success: false, 
                message: 'Category, description, and priority are required' 
            });
        }

        // Get tenant info
        const tenant = await Tenant.findByUserId(req.session.user.id);
        if (!tenant) {
            if (req.file) {
                fs.unlinkSync(req.file.path);
            }
            return res.status(400).json({ 
                success: false, 
                message: 'Tenant record not found' 
            });
        }

        // Check if tenant has an apartment assigned
        if (!tenant.ApartmentID) {
            if (req.file) {
                fs.unlinkSync(req.file.path);
            }
            return res.status(400).json({ 
                success: false, 
                message: 'No apartment assigned to you. Please contact the landlord.' 
            });
        }

        // Create emergency
        const imagePath = req.file ? '/uploads/emergencies/' + req.file.filename : null;
        const emergencyId = await Emergency.create({
            tenantId: tenant.TenantID,
            apartmentId: tenant.ApartmentID,
            category: category,
            description: description,
            priority: priority,
            imagePath: imagePath
        });

        // Fetch the complete emergency details
        const emergency = await Emergency.findById(emergencyId);

        // Send immediate alert to landlord/caretaker (background process)
        setImmediate(() => {
            EmergencyAlertService.sendImmediateAlert(emergency).catch(err => {
                console.error('Failed to send emergency alert:', err);
            });
        });

        res.json({ 
            success: true, 
            message: 'Emergency reported successfully and alerts sent!',
            emergencyId: emergencyId
        });
    } catch (error) {
        console.error('Error creating emergency:', error);
        if (req.file) {
            fs.unlinkSync(req.file.path);
        }
        res.status(500).json({ 
            success: false, 
            message: 'Error reporting emergency' 
        });
    }
});

// Update emergency status (landlord/caretaker only)
router.put('/:id/status', async (req, res) => {
    try {
        if (req.session.user.role !== 'landlord' && req.session.user.role !== 'caretaker') {
            return res.status(403).json({ 
                success: false, 
                message: 'Access denied' 
            });
        }

        const { status } = req.body;
        const validStatuses = ['Pending', 'In Progress', 'Resolved'];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({ 
                success: false, 
                message: 'Invalid status' 
            });
        }

        const success = await Emergency.updateStatus(
            req.params.id, 
            status, 
            status === 'Resolved' ? req.session.user.id : null
        );

        if (!success) {
            return res.status(404).json({ 
                success: false, 
                message: 'Emergency not found' 
            });
        }

        res.json({ 
            success: true, 
            message: 'Status updated successfully' 
        });
    } catch (error) {
        console.error('Error updating status:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error updating status' 
        });
    }
});

// Add response to emergency (landlord/caretaker only)
router.post('/:id/response', async (req, res) => {
    try {
        if (req.session.user.role !== 'landlord' && req.session.user.role !== 'caretaker') {
            return res.status(403).json({ 
                success: false, 
                message: 'Access denied' 
            });
        }

        const { response } = req.body;
        if (!response) {
            return res.status(400).json({ 
                success: false, 
                message: 'Response is required' 
            });
        }

        const success = await Emergency.addResponse(req.params.id, response, req.session.user.id);

        if (!success) {
            return res.status(404).json({ 
                success: false, 
                message: 'Emergency not found' 
            });
        }

        res.json({ 
            success: true, 
            message: 'Response added successfully' 
        });
    } catch (error) {
        console.error('Error adding response:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error adding response' 
        });
    }
});

// Get pending emergencies (dashboard widget)
router.get('/api/pending-count', async (req, res) => {
    try {
        if (req.session.user.role !== 'landlord' && req.session.user.role !== 'caretaker') {
            return res.status(403).json({ 
                success: false, 
                message: 'Access denied' 
            });
        }

        const pendingEmergencies = await Emergency.getPending(999, 0);
        const highPriorityCount = await Emergency.getHighPriorityCount();

        res.json({ 
            success: true, 
            total: pendingEmergencies.length,
            highPriority: highPriorityCount,
            emergencies: pendingEmergencies.slice(0, 5)
        });
    } catch (error) {
        console.error('Error fetching pending emergencies:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error fetching pending emergencies' 
        });
    }
});

module.exports = router;
