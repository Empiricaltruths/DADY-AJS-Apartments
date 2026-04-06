const fs = require('fs');
const path = require('path');

const runtimeFilePath = path.join(__dirname, 'emergencyContacts.runtime.json');

const defaultState = {
    servicesByCategory: {
        'Fire': [
            { name: '🚒 Fire Service', phone: '192', color: 'danger' }
        ],
        'Water Leakage': [
            { name: '🛠️ Plumber Contact', phone: '0532457360', color: 'info' },
            { name: '👷 Caretaker Contact', phone: '0557106478', color: 'secondary' }
        ],
        'Electrical Fault': [
            { name: '⚡ Utilities Company', phone: '1-800-752-6633', color: 'warning' },
            { name: '👷 Caretaker Contact', phone: '0557106478', color: 'secondary' }
        ],
        'Security Issue': [
            { name: '🚔 Police', phone: '191', color: 'dark' },
            { name: '👷 Caretaker Contact', phone: '0557106478', color: 'secondary' }
        ],
        'Medical Emergency': [
            { name: '🚑 Ambulance/Emergency', phone: '193', color: 'danger' },
            { name: '👷 Caretaker Contact', phone: '0557106478', color: 'secondary' }
        ]
    },
    futureRequirements: {
        notes: 'Add future contact numbers, categories, escalation rules, and integrations here.',
        customContacts: [],
        escalationRules: [],
        integrationEndpoints: []
    }
};

function cloneState(state) {
    return JSON.parse(JSON.stringify(state));
}

function loadState() {
    if (!fs.existsSync(runtimeFilePath)) {
        return cloneState(defaultState);
    }

    try {
        const fileContent = fs.readFileSync(runtimeFilePath, 'utf8');
        const parsed = JSON.parse(fileContent);
        return {
            servicesByCategory: parsed.servicesByCategory || cloneState(defaultState.servicesByCategory),
            futureRequirements: parsed.futureRequirements || cloneState(defaultState.futureRequirements)
        };
    } catch (error) {
        console.error('Failed to read emergency runtime config, using defaults:', error.message);
        return cloneState(defaultState);
    }
}

function saveState(state) {
    fs.writeFileSync(runtimeFilePath, JSON.stringify(state, null, 2), 'utf8');
}

let currentState = loadState();

const emergencyContactConfig = {
    getServicesForCategory(category) {
        return currentState.servicesByCategory[category] || [];
    },

    getState() {
        return cloneState(currentState);
    },

    updatePrimaryContacts({ firePhone, plumberPhone, caretakerPhone, futureNotes }) {
        const nextState = cloneState(currentState);

        nextState.servicesByCategory.Fire = [
            { name: '🚒 Fire Service', phone: firePhone, color: 'danger' }
        ];

        nextState.servicesByCategory['Water Leakage'] = [
            { name: '🛠️ Plumber Contact', phone: plumberPhone, color: 'info' },
            { name: '👷 Caretaker Contact', phone: caretakerPhone, color: 'secondary' }
        ];

        nextState.servicesByCategory['Electrical Fault'] = [
            { name: '⚡ Utilities Company', phone: '1-800-752-6633', color: 'warning' },
            { name: '👷 Caretaker Contact', phone: caretakerPhone, color: 'secondary' }
        ];

        nextState.servicesByCategory['Security Issue'] = [
            { name: '🚔 Police', phone: '191', color: 'dark' },
            { name: '👷 Caretaker Contact', phone: caretakerPhone, color: 'secondary' }
        ];

        nextState.servicesByCategory['Medical Emergency'] = [
            { name: '🚑 Ambulance/Emergency', phone: '193', color: 'danger' },
            { name: '👷 Caretaker Contact', phone: caretakerPhone, color: 'secondary' }
        ];

        nextState.futureRequirements.notes = futureNotes;

        saveState(nextState);
        currentState = nextState;
    }
};

module.exports = emergencyContactConfig;
