const mongoose = require('mongoose');

const foodTypeSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true // No duplicate types
    },
    imageURL:{
        type: String,
        required: true
    }
}, { timestamps: true });

module.exports = mongoose.model('FoodType', foodTypeSchema);
