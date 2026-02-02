
const nodemailer = require('nodemailer');
require('dotenv').config();

// Create transporter
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Function to send email
// Function to send email
const sendEmail = async ({ to, subject, textContent, htmlContent }) => {
    try {
        const mailOptions = {
            from: `"FoodDelivery App" <${process.env.EMAIL_USER}>`,
            to,
            subject,
            text: textContent,
            html: htmlContent || textContent  // Optional fallback
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('Email sent: ', info.messageId);
        return info;
    } catch (error) {
        console.error('Error sending email: ', error.message);
        throw new Error('Email sending failed');
    }
};

module.exports = sendEmail;
