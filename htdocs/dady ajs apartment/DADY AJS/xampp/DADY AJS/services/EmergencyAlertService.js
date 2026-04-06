const db = require('../database/db');
const emergencyContactConfig = require('../config/emergencyContacts');
let nodemailer;
try {
    nodemailer = require('nodemailer');
} catch (error) {
    console.warn('⚠️ Nodemailer not installed. Email alerts will be disabled.');
    nodemailer = null;
}

class EmergencyAlertService {
    // Initialize email transporter (using SMTP)
    static getMailTransporter() {
        if (!nodemailer) {
            console.warn('⚠️ Email service not available');
            return null;
        }
        return nodemailer.createTransport({
            host: process.env.MAIL_HOST || 'smtp.gmail.com',
            port: process.env.MAIL_PORT || 587,
            secure: false,
            auth: {
                user: process.env.MAIL_USER || 'your-email@gmail.com',
                pass: process.env.MAIL_PASSWORD || 'your-app-password'
            }
        });
    }

    // Get emergency level/severity
    static getEmergencyLevel(category, priority) {
        const CRITICAL = ['Fire', 'Medical Emergency'];
        const HIGH_RISK = ['Electrical Fault', 'Security Issue', 'Water Leakage'];
        
        if (CRITICAL.includes(category) && priority === 'High') {
            return 'CRITICAL';
        } else if (HIGH_RISK.includes(category) && (priority === 'High' || priority === 'Medium')) {
            return 'HIGH';
        }
        return 'STANDARD';
    }

    // Send immediate alert to landlord/caretaker
    static async sendImmediateAlert(emergency) {
        try {
            const level = this.getEmergencyLevel(emergency.Category, emergency.Priority);
            
            // Get all landlords and caretakers
            const landlords = await db.query('SELECT * FROM users WHERE Role IN ("landlord", "caretaker")');
            
            if (landlords[0].length === 0) {
                console.log('No landlord/caretaker found for alert');
                return;
            }

            const recipients = landlords[0];
            
            // Create alert message
            const subject = `🚨 ${level} EMERGENCY ALERT - ${emergency.Category} at Apt ${emergency.ApartmentNumber}`;
            const emergencyLink = `http://localhost:3000/emergencies/${emergency.EmergencyID}`;
            
            let htmlContent = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="background: ${level === 'CRITICAL' ? '#dc3545' : level === 'HIGH' ? '#ff6b6b' : '#ffc107'}; color: white; padding: 20px; border-radius: 5px 5px 0 0;">
                        <h1 style="margin: 0;">🚨 EMERGENCY ALERT</h1>
                        <p style="margin: 5px 0 0 0;">Level: <strong>${level}</strong></p>
                    </div>
                    
                    <div style="border: 1px solid #ddd; padding: 20px; background: #f9f9f9;">
                        <h2 style="color: #333; margin-top: 0;">${emergency.Category}</h2>
                        
                        <div style="background: white; padding: 15px; border-left: 4px solid ${level === 'CRITICAL' ? '#dc3545' : '#ff6b6b'}; margin: 15px 0;">
                            <p><strong>🏠 Apartment:</strong> ${emergency.ApartmentNumber}</p>
                            <p><strong>👤 Tenant:</strong> ${emergency.TenantName}</p>
                            <p><strong>📞 Phone:</strong> <a href="tel:${emergency.TenantPhone}">${emergency.TenantPhone}</a></p>
                            <p><strong>⏰ Reported:</strong> ${new Date(emergency.ReportedDate).toLocaleString()}</p>
                            <p><strong>🎯 Priority:</strong> ${emergency.Priority}</p>
                        </div>
                        
                        <div style="background: white; padding: 15px; margin: 15px 0; border-radius: 5px;">
                            <h3 style="margin-top: 0; color: #333;">Description:</h3>
                            <p style="color: #666; line-height: 1.6;">${emergency.Description}</p>
                        </div>
            `;

            // Add emergency service links based on category
            const serviceLinks = this.getEmergencyServiceLinks(emergency.Category);
            if (serviceLinks.length > 0) {
                htmlContent += `
                    <div style="background: #fff3cd; padding: 15px; border-radius: 5px; margin: 15px 0;">
                        <h3 style="margin-top: 0; color: #856404;">🚑 EMERGENCY SERVICES:</h3>
                        <p style="color: #856404;">Quick dial emergency services:</p>
                `;
                serviceLinks.forEach(service => {
                    htmlContent += `<p><a href="tel:${service.phone}" style="background: #ff6b6b; color: white; padding: 10px 15px; text-decoration: none; border-radius: 3px; display: inline-block; margin: 5px 5px 5px 0;">${service.name} - ${service.phone}</a></p>`;
                });
                htmlContent += `</div>`;
            }

            htmlContent += `
                        <div style="margin: 20px 0;">
                            <a href="${emergencyLink}" style="background: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
                                VIEW FULL DETAILS & RESPOND
                            </a>
                        </div>
            `;

            if (level === 'CRITICAL') {
                htmlContent += `
                    <div style="background: #ffcccc; border: 2px solid #dc3545; padding: 15px; border-radius: 5px; margin: 15px 0;">
                        <p style="color: #721c24; margin: 0;"><strong>⚠️ CRITICAL EMERGENCY:</strong> This is a critical situation. Immediate action required. If not already contacted, please call emergency services directly.</p>
                    </div>
                `;
            }

            htmlContent += `
                    </div>
                    <div style="background: #f0f0f0; padding: 15px; border-radius: 0 0 5px 5px; text-align: center; font-size: 12px; color: #666;">
                        <p>DADY AJS Apartment Management - Emergency Alert System</p>
                    </div>
                </div>
            `;

            // Send emails
            for (const recipient of recipients) {
                try {
                    await this.sendEmail({
                        to: recipient.Email,
                        subject: subject,
                        html: htmlContent
                    });
                    console.log(`✅ Alert sent to ${recipient.Email}`);
                } catch (error) {
                    console.error(`Failed to send alert to ${recipient.Email}:`, error.message);
                }
            }

            // Create notification in database
            for (const recipient of recipients) {
                await db.query(
                    'INSERT INTO notifications (UserID, Title, Message, Type) VALUES (?, ?, ?, ?)',
                    [
                        recipient.UserID,
                        `🚨 ${level} EMERGENCY - ${emergency.Category}`,
                        `Apartment ${emergency.ApartmentNumber}: ${emergency.Description.substring(0, 100)}...`,
                        level === 'CRITICAL' ? 'Error' : 'Warning'
                    ]
                );
            }

            return true;
        } catch (error) {
            console.error('Error sending emergency alert:', error);
            return false;
        }
    }

    // Get emergency service links based on category
    static getEmergencyServiceLinks(category) {
        return emergencyContactConfig.getServicesForCategory(category);
    }

    // Send email
    static async sendEmail({ to, subject, html }) {
        if (!nodemailer) {
            console.log('📧 Email would be sent to:', to, '(nodemailer not available)');
            return false;
        }
        
        try {
            const transporter = this.getMailTransporter();
            
            if (!transporter) {
                return false;
            }
            
            await transporter.sendMail({
                from: process.env.MAIL_FROM || 'noreply@dadyajs.com',
                to: to,
                subject: subject,
                html: html
            });
            
            return true;
        } catch (error) {
            console.error('Email send error:', error);
            return false;
        }
    }

    // Log emergency
    static async logEmergency(emergencyId, action, details) {
        try {
            await db.query(
                'INSERT INTO emergency_logs (EmergencyID, Action, Details, LoggedAt) VALUES (?, ?, ?, NOW())',
                [emergencyId, action, JSON.stringify(details)]
            );
        } catch (error) {
            console.error('Error logging emergency:', error);
        }
    }
}

module.exports = EmergencyAlertService;
