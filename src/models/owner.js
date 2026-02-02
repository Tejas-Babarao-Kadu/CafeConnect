const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');


const ownerSchema = new mongoose.Schema({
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

    refreshtoken: { // ✅ Add this field
        type: String,
        default: null
    },
    

         
}, { timestamps: true });


ownerSchema.methods.generateAccessToken = function(){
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
ownerSchema.methods.generateRefreshToken = function(){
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

module.exports = mongoose.model('Owner', ownerSchema);
