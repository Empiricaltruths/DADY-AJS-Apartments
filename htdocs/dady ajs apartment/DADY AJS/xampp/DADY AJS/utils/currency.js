// Currency utility functions
const CURRENCY_SYMBOLS = {
    'USD': '$',
    'GHS': '₵'
};

const CURRENCY_NAMES = {
    'USD': 'US Dollar',
    'GHS': 'Ghana Cedis'
};

function formatCurrency(amount, currency = 'USD') {
    const symbol = CURRENCY_SYMBOLS[currency] || '$';
    const num = parseFloat(amount) || 0;
    return `${symbol}${num.toFixed(2)}`;
}

function getCurrencySymbol(currency) {
    return CURRENCY_SYMBOLS[currency] || '$';
}

function getCurrencyName(currency) {
    return CURRENCY_NAMES[currency] || 'US Dollar';
}

module.exports = {
    formatCurrency,
    getCurrencySymbol,
    getCurrencyName,
    CURRENCY_SYMBOLS,
    CURRENCY_NAMES
};
