// models/cafe.js
const mongoose = require('mongoose');

const cafeSchema = new mongoose.Schema({
    isCafeOpen: {
        type: Boolean,
        default: true
    }
    
}, { timestamps: true });

module.exports = mongoose.model('Cafe', cafeSchema);
