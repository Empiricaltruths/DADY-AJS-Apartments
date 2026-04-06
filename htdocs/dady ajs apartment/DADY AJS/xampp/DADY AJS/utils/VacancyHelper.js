// Helper function to update apartment status and notify agents
// Call this when an apartment becomes vacant

const db = require('../database/db');
const VacancyNotification = require('../models/VacancyNotification');
const Apartment = require('../models/Apartment');

async function notifyAgentsOfVacancy(apartmentId) {
    try {
        const apartment = await Apartment.getById(apartmentId);
        
        if (!apartment) {
            throw new Error('Apartment not found');
        }
        
        if (apartment.Status !== 'Vacant') {
            // Update apartment status to vacant first
            await db.query('UPDATE Apartments SET Status = "Vacant" WHERE ApartmentID = ?', [apartmentId]);
        }
        
        // Create notifications for all agents
        const notificationCount = await VacancyNotification.create(apartmentId);
        
        console.log(`✅ Vacancy notifications sent to ${notificationCount} agent(s) for Apartment ${apartment.ApartmentNumber}`);
        
        return {
            success: true,
            apartmentId,
            apartmentNumber: apartment.ApartmentNumber,
            notifyCount: notificationCount
        };
    } catch (error) {
        console.error('❌ Error notifying agents:', error.message);
        throw error;
    }
}

// Export for use in routes/models
module.exports = {
    notifyAgentsOfVacancy
};
