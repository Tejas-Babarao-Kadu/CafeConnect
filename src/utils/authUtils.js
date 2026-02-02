require('dotenv').config();
const bcrypt = require('bcrypt');
const crypto = require('crypto');

const ENCRYPTION_SECRET = process.env.ENCRYPTION_SECRET || 'mysecretkey12345678901234567890';
const IV_LENGTH = 16;


const hashPassword = async (password, saltRounds = 10) => {
    try {
        const hashedPassword = await bcrypt.hash(password, saltRounds);
        return hashedPassword;
    } catch (error) {
        throw new Error(`Password hashing failed: ${error.message}`);
    }
};

const generateOTP = (length = 6) => {
    const digits = '0123456789';
    let otp = '';
    for (let i = 0; i < length; i++) {
        const randomIndex = Math.floor(Math.random() * digits.length);
        otp += digits[randomIndex];
    }
    return otp;
};


const generateRandomString = (length = 10, chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789') => {
    let result = '';
    for (let i = 0; i < length; i++) {
        const randomIndex = Math.floor(Math.random() * chars.length);
        result += chars[randomIndex];
    }
    return result;
};



// const encryptOTP = (otp) => {
//     const secret = process.env.ENCRYPTION_SECRET;
//     if (!secret || secret.length !== 32) {
//         throw new Error('ENCRYPTION_SECRET must be 32 characters long');
//     }
//     const iv = crypto.randomBytes(16); 
//     const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(secret), iv);
//     let encrypted = cipher.update(otp, 'utf8', 'hex');
//     encrypted += cipher.final('hex');
//     return `${iv.toString('hex')}:${encrypted}`; 
// };



// const decryptOTP = (encryptedData) => {
//     const secret = process.env.ENCRYPTION_SECRET;
//     if (!secret || secret.length !== 32) {
//         throw new Error('ENCRYPTION_SECRET must be 32 characters long');
//     }
//     const [ivHex, encrypted] = encryptedData.split(':');
//     const iv = Buffer.from(ivHex, 'hex');
//     const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(secret), iv);
//     let decrypted = decipher.update(encrypted, 'hex', 'utf8');
//     decrypted += decipher.final('utf8');
//     return decrypted;
// };




// const encryptData = (data) => {

//     if (!ENCRYPTION_SECRET || ENCRYPTION_SECRET.length !== 32) {
//         throw new Error('ENCRYPTION_SECRET must be 32 characters long');
//     }
//     const iv = crypto.randomBytes(IV_LENGTH);
//     const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_SECRET), iv);
//     let encrypted = cipher.update(JSON.stringify(data));
//     encrypted = Buffer.concat([encrypted, cipher.final()]);
//     return iv.toString('hex') + ':' + encrypted.toString('hex');
// };



// const decryptData = (encryptedData) => {

//     if (!ENCRYPTION_SECRET || ENCRYPTION_SECRET.length !== 32) {
//         throw new Error('ENCRYPTION_SECRET must be 32 characters long');
//     }
//     const [ivHex, encrypted] = encryptedData.split(':');
//     const iv = Buffer.from(ivHex, 'hex');
//     const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_SECRET), iv);
//     let decrypted = decipher.update(Buffer.from(encrypted, 'hex'));
//     decrypted = Buffer.concat([decrypted, decipher.final()]);
//     return JSON.parse(decrypted.toString());
// };


module.exports = { generateOTP, generateRandomString, hashPassword};