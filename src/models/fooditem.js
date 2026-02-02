const { required } = require('joi');
const mongoose = require('mongoose');

const foodItemSchema = new mongoose.Schema({
    itemName: { 
        type: String,
         required: true },

    price: { 
        type: Number, 
        required: true },

    description: String,
    isAvailable: { 
        type: Boolean,
         default: true },

    foodtype:{
        type : mongoose.Schema.ObjectId,
        ref: 'FoodType',
        required: true

    },
    
    imageURL:{
        type: String,
        required: true
    }
}, { timestamps: true });

module.exports = mongoose.model('FoodItem', foodItemSchema);
