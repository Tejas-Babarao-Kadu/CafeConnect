const mongoose = require('mongoose');
// const { DB_NAME } = require("../../constants.js");

const connectdb = async () => {
    try {
        await mongoose.connect(`${process.env.MONGODB_URL}`);
        console.log('MongoDB connected successfully');
    } catch (error) {
        console.error('MongoDB connection error:', error.message);
        process.exit(1);
    }
}

module.exports = connectdb;
