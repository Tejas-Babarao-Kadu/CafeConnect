const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');


const userSchema = new mongoose.Schema({
    name: { 
        type: String, 
        required: true },

    email: { 
        type: String,
         required: true, 
         unique: true },
    password: { 
        type: String, 
        required: true },

    phoneNumber: { 
        type: String, 
        required: true },

    RefreshToken:{
        type: String
        },

    addresses: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Address',
    required: true
}],

    orderHistory: [{ 
        type: mongoose.Schema.Types.ObjectId,
         ref: 'Order' }]

}, { timestamps: true });

userSchema.methods.generateAccessToken = function(){
    return jwt.sign(
        {
            name: this.name,
            email: this.email
        },
        process.env.ACCESS_TOKEN_SECRET,
        {
            expiresIn: process.env.ACCESS_TOKEN_EXPIRY
        }
    )
}
userSchema.methods.generateRefreshToken = function(){
    return jwt.sign(
        {
            name: this.name,
            email: this.email
        },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn: process.env.REFRESH_TOKEN_EXPIRY
        }
    )
}


module.exports = mongoose.model("User", userSchema);
