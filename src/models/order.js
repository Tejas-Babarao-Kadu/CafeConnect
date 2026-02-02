const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    userId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User',
         required: true },

    items: [{
        foodItem: { type: mongoose.Schema.Types.ObjectId,
            ref: 'FoodItem', 
            required: true },
        quantity: { type: Number,
             required: true }
    }],
    totalPrice: { 
        type: Number, 
        required: true },

    orderStatus: { 
        type: String,
         enum: ['pending', 'accepted', 'preparing', 'completed', 'cancelled'],
          default: 'pending' },

    paymentStatus: { 
        type: String, 
        enum: ['paid', 'failed'], 
        required: true },
        
    orderTime: { 
        type: Date, 
        default: Date.now },

    description: String,
    
    deliveryAddress: {
         type: mongoose.Schema.Types.ObjectId,
          ref: 'Address', 
          required: true }

}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
