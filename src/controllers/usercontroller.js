//controllers/usercontroller
const Joi = require('joi');
const { generateRandomString, hashPassword,  generateOTP } = require('../utils/authUtils.js');
const bcrypt = require('bcrypt');


const Address = require('../models/address.js');
const User = require('../models/user.js');
const sendEmail = require('../utils/nodemailer.js');
const jwt = require('jsonwebtoken');
const fooditems = require('../models/fooditem.js');
const foodtype = require('../models/typeoffoods.js');
const Order = require('../models/order.js');



const generateaccessandrefreshtokens = async (_id) => {
    try {
        const userintokens = await User.findById(_id);

        const accesstoken = userintokens.generateAccessToken();
        const refreshtoken = userintokens.generateRefreshToken();

        userintokens.refreshtoken = refreshtoken;
        await userintokens.save({ validateBeforeSave: false });

        return { accesstoken, refreshtoken };

    } catch (error) {
        console.error('generate access and refresh tokens error:', error);
;
        
        throw new Error('Something went wrong while generating refresh and access tokens');
    }
};


const register = async (req, res) => {
    try {
        const { name, password, phoneNumber, email, addresses } = req.body;

const schema = Joi.object({
       name: Joi.string()
        .min(4)
        .pattern(/^[a-zA-Z\s]+$/)
        .required()
        .messages({
            'string.min': 'Name must be more than 3 characters long',
            'string.pattern.base': 'Name must contain only letters and spaces',
            'any.required': 'Name is required'
        }),

    password: Joi.string()
        .min(8)
        .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])/)
        .required()
        .messages({
            'string.min': 'Password must be at least 8 characters long',
            'string.pattern.base': 'Password must contain uppercase, lowercase, numbers, and symbols',
            'any.required': 'Password is required'
        }),

    phoneNumber: Joi.string()
        .length(10)
        .pattern(/^\d+$/)
        .required()
        .messages({
            'string.length': 'Mobile number must be exactly 10 digits',
            'string.pattern.base': 'Mobile number must contain only digits',
            'any.required': 'Mobile number is required'
        }),

    email: Joi.string()
        .email({ tlds: { allow: false } })
        .required()
        .messages({
            'string.email': 'Invalid email format',
            'any.required': 'Email ID is required'
        }),

    addresses: Joi.array().items(
        Joi.object({
            type: Joi.string().valid('normal', 'hospital').required()
                .messages({
                    'any.required': 'Address type is required',
                    'any.only': 'Address type must be either "normal" or "hospital"'
                }),
                label: Joi.string()
        .min(2)
        .required()
        .messages({
            
            'any.required': 'label for address is required'
        }),

            // Normal address validations
            street: Joi.when('type', {
                is: 'normal',
                then: Joi.string().min(3).required().messages({
                    'string.min': 'Street must be at least 3 characters long',
                    'any.required': 'Street is required for normal address'
                }),
                otherwise: Joi.forbidden()
            }),

            area: Joi.when('type', {
                is: 'normal',
                then: Joi.string().min(3).required().messages({
                    'string.min': 'Area must be at least 3 characters long',
                    'any.required': 'Area is required for normal address'
                }),
                otherwise: Joi.forbidden()
            }),

            houseNumber: Joi.when('type', {
                is: 'normal',
                then: Joi.number().required().messages({
                    'any.required': 'House number is required for normal address',
                    'number.base': 'House number must be a number'
                }),
                otherwise: Joi.forbidden()
            }),

            landmark: Joi.when('type', {
                is: 'normal',
                then: Joi.string().min(3).required().messages({
                    'string.min': 'Landmark must be at least 3 characters long',
                    'any.required': 'Landmark is required for normal address'
                }),
                otherwise: Joi.forbidden()
            }),

            // Hospital address validations
            buildingName: Joi.when('type', {
                is: 'hospital',
                then: Joi.string().min(3).required().messages({
                    'string.min': 'Building name must be at least 3 characters long',
                    'any.required': 'Building name is required for hospital address'
                }),
                otherwise: Joi.forbidden()
            }),

            wardNumber: Joi.when('type', {
                is: 'hospital',
                then: Joi.number().required().messages({
                    'any.required': 'Ward number is required for hospital address',
                    'number.base': 'Ward number must be a number'
                }),
                otherwise: Joi.forbidden()
            }),

            wardName: Joi.when('type', {
                is: 'hospital',
                then: Joi.string().min(3).required().messages({
                    'string.min': 'Ward name must be at least 3 characters long',
                    'any.required': 'Ward name is required for hospital address'
                }),
                otherwise: Joi.forbidden()
            }),

            bedNumber: Joi.when('type', {
                is: 'hospital',
                then: Joi.number().required().messages({
                    'any.required': 'Bed number is required for hospital address',
                    'number.base': 'Bed number must be a number'
                }),
                otherwise: Joi.forbidden()
            }),

            block: Joi.when('type', {
                is: 'hospital',
                then: Joi.string().min(1).required().messages({
                    'string.min': 'Block name must be at least 1 character long',
                    'any.required': 'Block is required for hospital address'
                }),
                otherwise: Joi.forbidden()
            }),

            floorNumber: Joi.when('type', {
                is: 'hospital',
                then: Joi.number().required().messages({
                    'any.required': 'Floor number is required for hospital address',
                    'number.base': 'Floor number must be a number'
                }),
                otherwise: Joi.forbidden()
            })
        })
    ).min(1).required().messages({
        'array.min': 'At least one address must be provided',
        'any.required': 'Addresses are required'
    })
});
        
        const { error, value } = schema.validate({ name, password, phoneNumber, email, addresses });
        if (error) return res.status(400).json({ error: error.details[0].message });

        const existingUser = await User.findOne({ email: value.email });
        if (existingUser) return res.status(400).json({ error: 'Email ID is already registered' });

        const hashedPassword = await hashPassword(value.password);
        const otp = generateOTP(6);

        const userData = {
            name: value.name,
            password: hashedPassword,
            phoneNumber: value.phoneNumber,
            email: value.email,
            addresses: value.addresses
        };

        // Store raw OTP and userData directly in cookies (unsecured for learning purposes)
        res.cookie('tempUserOTP', otp, {
            httpOnly: true,
            secure: false,
            sameSite: 'lax',
            maxAge: 5 * 60 * 1000,
            path: '/'
        });

        res.cookie('tempUserRegistrationData', JSON.stringify(userData), {
            httpOnly: true,
            secure: false,
            sameSite: 'lax',
            maxAge: 10 * 60 * 1000,
            path: '/'
        });

        await sendEmail({
            role: 'user',
            to: value.email,
            subject: 'Your Registration OTP',
            textContent: `Hello ${value.name},\n\nYour OTP is: ${otp}\n\nPlease use this to complete your registration.\n\nBest regards,\nFood Delivery Team`,
            htmlContent: `<p>Hello ${value.name},</p><p>Your OTP is: <strong>${otp}</strong></p><p>Please use this to complete your registration.</p><p>Best regards,<br>Food Delivery Team</p>`
        });

        res.status(200).json({
            message: 'OTP sent to your email. Please verify at /api/user/verify-otp',
            nextStep: '/api/user/verify-otp'
        });

    } catch (error) {
        console.error('Registration error:', error.message);
        res.status(500).json({ error: 'Server error in register conroller of user catch' });
    }
};

const verifyOTP = async (req, res) => {
    try {
        const { otp } = req.body;

        const schema = Joi.object({
            otp: Joi.string().length(6).pattern(/^\d+$/).required()
        });

        const { error } = schema.validate({ otp });
        if (error) return res.status(400).json({ error: error.details[0].message });

        const storedOTP = req.cookies.tempUserOTP;
        if (!storedOTP) return res.status(400).json({ error: 'OTP not found or expired. Please restart registration.' });

        if (otp !== storedOTP) return res.status(400).json({ error: 'Invalid OTP' });

        const userDataCookie = req.cookies.tempUserRegistrationData;
        if (!userDataCookie) return res.status(400).json({ error: 'Registration data not found or expired. Please restart registration.' });

        const tempUserData = JSON.parse(userDataCookie);

        const newUser = new User({
            name: tempUserData.name,
            password: tempUserData.password,
            phoneNumber: tempUserData.phoneNumber,
            email: tempUserData.email
        });

        // await newUser.save();

        const savedAddresses = [];
        for (const addr of tempUserData.addresses) {
            const data = { userId: newUser._id, type: addr.type };
            data.label = addr.label;
            if (addr.type === 'normal') {
                data.street = addr.street;
                data.area = addr.area;
                data.houseNumber = addr.houseNumber;
                data.landmark = addr.landmark;
            } else {
                data.buildingName = addr.buildingName;
                data.wardNumber = addr.wardNumber;
                data.wardName = addr.wardName;
                data.bedNumber = addr.bedNumber;
                data.block = addr.block;
                data.floorNumber = addr.floorNumber;
            }
            const createdAddr = await Address.create(data);
            savedAddresses.push(createdAddr._id);
        }

        newUser.addresses = savedAddresses;
        await newUser.save();

        res.clearCookie('tempUserOTP', { path: '/' });
        res.clearCookie('tempUserRegistrationData', { path: '/' });

        const {accesstoken,refreshtoken} = await generateaccessandrefreshtokens(newUser._id)

       const registereduser = await User.findById(newUser._id).select("-password -refreshtoken");

const options = {
    httpOnly: true,
    secure: false, // 👉 use true if using HTTPS
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
};

return res
    .status(200)
    .cookie('accessToken', accesstoken, { ...options, maxAge: 15 * 60 * 1000 }) // 15 minutes for access token
    .cookie('refreshToken', refreshtoken, options) // 7 days for refresh token
    .json({
        message: 'Registration successful. Redirecting to profile page',
        nextStep: '/api/user/dashboard',
        user: { id: registereduser._id, name: registereduser.name, email: registereduser.email }
    });




    } catch (error) {
        console.error('OTP verification error:', error.message);
        res.status(500).json({ error: 'Server error in verifyotp controller for user catch' });
        console.log('Cookies:', req.cookies);
    }
};


const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const schema = Joi.object({
            email: Joi.string().email().required().messages({
                'any.required': 'Email ID is required',
                'string.email': 'Invalid email format'
            }),
            password: Joi.string().required().messages({
                'any.required': 'Password is required'
            })
        });

        const { error } = schema.validate({ email, password });
        if (error) {
            return res.status(400).json({ error: error.details[0].message });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        // ✅ Generate access and refresh tokens
        const { accesstoken, refreshtoken } = await generateaccessandrefreshtokens(user._id);

        const options = {
            httpOnly: true,
            secure: false, // 👉 use true if using HTTPS
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days for refresh token
        };

        return res
            .status(200)
            .cookie('accessToken', accesstoken, { ...options, maxAge: 15 * 60 * 1000 }) // 15 min
            .cookie('refreshToken', refreshtoken, options) // 7 days
            .json({
                message: 'Login successful. Redirecting to dashboard.',
                nextStep: '/api/user/dashboard',
                user: { id: user._id, name: user.name, email: user.email }
            });

    } catch (error) {
        console.error('login error:', error.message);
        res.status(500).json({ error: 'Server error in login controller catch of user' });
    }
};

const updateUserProfile = async (req, res) => {
    try {
        const { name, password, phoneNumber } = req.body;

        // ✅ Validate Input
        const schema = Joi.object({
            name: Joi.string()
                .min(4)
                .pattern(/^[a-zA-Z\s]+$/)
                .optional()
                .messages({
                    'string.min': 'Name must be at least 4 characters long',
                    'string.pattern.base': 'Name must contain only letters and spaces'
                }),

            password: Joi.string()
                .min(8)
                .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])/)
                .optional()
                .messages({
                    'string.min': 'Password must be at least 8 characters long',
                    'string.pattern.base': 'Password must contain uppercase, lowercase, numbers, and symbols'
                }),

            phoneNumber: Joi.string()
                .length(10)
                .pattern(/^\d+$/)
                .optional()
                .messages({
                    'string.length': 'Mobile number must be exactly 10 digits',
                    'string.pattern.base': 'Mobile number must contain only digits'
                })
        });

        const { error } = schema.validate({ name, password, phoneNumber });
        if (error) {
            return res.status(400).json({ error: error.details[0].message });
        }

        const userId = req.user.id; // You must get this from your authentication middleware.

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // ✅ Update only the fields provided
        if (name) user.name = name;
        if (phoneNumber) user.phoneNumber = phoneNumber;
        if (password) user.password = await hashPassword(password); // Rehash new password

        await user.save();

        return res.status(200).json({
            message: 'Profile updated successfully',
            user: {
                id: user._id,
                name: user.name,
                email: user.email, // Still showing email (not editable)
                phoneNumber: user.phoneNumber
            }
        });

    } catch (error) {
        console.error('Update profile error:', error.message);
        return res.status(500).json({ error: 'Server error in update profile controller' });
    }
};

const logout = async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.user._id, // Correct: it should be lowercase 'user' if you're attaching it in the middleware
            { $set: { refreshToken: undefined } }, // refreshToken should match your schema field
            { new: true } // To get the updated user document
        );
            const options = {
    httpOnly: true,
    secure: true
};

return res
    .status(200)
    .clearCookie('accessToken', options) // 15 minutes for access token
    .cookie('refreshToken',  options) // 7 days for refresh token
    .json({
        message: 'logged out successfully successful.',
    
    });
        
    } catch (error) {
        return res.status(500).json({ message: 'Server error in logout controller in user in catch', error: error.message });
    }
};

const deleteAddress = async (req, res) => {
    try {
        const userId = req.user._id; // User ID from authentication middleware
        const { addressId } = req.params; // Address ID from URL params

        // ✅ Step 1: Find the user
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ error: 'User not found' });

        // ✅ Step 2: Check address count
        if (user.addresses.length <= 1) {
            return res.status(400).json({ error: 'You must have at least one address. Cannot delete the last address.' });
        }

        // ✅ Step 3: Check if address exists in user's addresses
        if (!user.addresses.includes(addressId)) {
            return res.status(400).json({ error: 'Address not found in your saved addresses' });
        }

        // ✅ Step 4: Remove address from Address collection
        await Address.findByIdAndDelete(addressId);

        // ✅ Step 5: Remove address reference from user
        user.addresses = user.addresses.filter(id => id.toString() !== addressId);
        await user.save();

        return res.status(200).json({ message: 'Address deleted successfully' });
    } catch (error) {
        console.error('Error deleting address:', error.message);
        return res.status(500).json({ error: 'Server error in delete address controller' });
    }
};


const editAddress = async (req, res) => {
    try {
        const userId = req.user._id; // From authentication middleware
        const { addressId } = req.params; // From route parameter
        const updateData = req.body; // Fields to update

        // ✅ Step 1: Check if address belongs to user
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ error: 'User not found' });

        if (!user.addresses.includes(addressId)) {
            return res.status(400).json({ error: 'Address not found in your saved addresses' });
        }

        // ✅ Step 2: Find the address document
        const address = await Address.findById(addressId);
        if (!address) return res.status(404).json({ error: 'Address not found' });

        // ✅ Step 3: Validate input based on address type
        let schema;

        if (address.type === 'normal') {
            schema = Joi.object({
                label: Joi.string().min(2).optional(),
                street: Joi.string().min(3).optional(),
                area: Joi.string().min(3).optional(),
                houseNumber: Joi.number().optional(),
                landmark: Joi.string().min(3).optional(),

                // Disallow hospital fields
                buildingName: Joi.forbidden().messages({ 'any.unknown': 'You cannot update hospital fields for a normal address' }),
                wardNumber: Joi.forbidden().messages({ 'any.unknown': 'You cannot update hospital fields for a normal address' }),
                wardName: Joi.forbidden().messages({ 'any.unknown': 'You cannot update hospital fields for a normal address' }),
                bedNumber: Joi.forbidden().messages({ 'any.unknown': 'You cannot update hospital fields for a normal address' }),
                block: Joi.forbidden().messages({ 'any.unknown': 'You cannot update hospital fields for a normal address' }),
                floorNumber: Joi.forbidden().messages({ 'any.unknown': 'You cannot update hospital fields for a normal address' })
            });
        } else if (address.type === 'hospital') {
            schema = Joi.object({
                label: Joi.string().min(2).optional(),
                buildingName: Joi.string().min(3).optional(),
                wardNumber: Joi.number().optional(),
                wardName: Joi.string().min(3).optional(),
                bedNumber: Joi.number().optional(),
                block: Joi.string().min(1).optional(),
                floorNumber: Joi.number().optional(),

                // Disallow normal fields
                street: Joi.forbidden().messages({ 'any.unknown': 'You cannot update normal fields for a hospital address' }),
                area: Joi.forbidden().messages({ 'any.unknown': 'You cannot update normal fields for a hospital address' }),
                houseNumber: Joi.forbidden().messages({ 'any.unknown': 'You cannot update normal fields for a hospital address' }),
                landmark: Joi.forbidden().messages({ 'any.unknown': 'You cannot update normal fields for a hospital address' })
            });
        }

        const { error } = schema.validate(updateData);
        if (error) return res.status(400).json({ error: error.details[0].message });

        // ✅ Step 4: Update allowed fields
        if (updateData.label !== undefined) address.label = updateData.label;

        if (address.type === 'normal') {
            if (updateData.street !== undefined) address.street = updateData.street;
            if (updateData.area !== undefined) address.area = updateData.area;
            if (updateData.houseNumber !== undefined) address.houseNumber = updateData.houseNumber;
            if (updateData.landmark !== undefined) address.landmark = updateData.landmark;
        } else if (address.type === 'hospital') {
            if (updateData.buildingName !== undefined) address.buildingName = updateData.buildingName;
            if (updateData.wardNumber !== undefined) address.wardNumber = updateData.wardNumber;
            if (updateData.wardName !== undefined) address.wardName = updateData.wardName;
            if (updateData.bedNumber !== undefined) address.bedNumber = updateData.bedNumber;
            if (updateData.block !== undefined) address.block = updateData.block;
            if (updateData.floorNumber !== undefined) address.floorNumber = updateData.floorNumber;
        }

        await address.save();

        return res.status(200).json({ message: 'Address updated successfully', address });

    } catch (error) {
        console.error('Error updating address:', error.message);
        return res.status(500).json({ error: 'Server error in edit address controller' });
    }
};
 

const addAddress = async (req, res) => {
    try {
        const userId = req.user._id; // From authentication middleware
        const { type, label } = req.body;

        // ✅ Step 1: Validate address type first
        if (type !== 'normal' && type !== 'hospital') {
            return res.status(400).json({ error: 'Address type must be either "normal" or "hospital"' });
        }

        // ✅ Step 2: Build type-specific Joi schema
        let schema;

        if (type === 'normal') {
            schema = Joi.object({
                type: Joi.string().valid('normal').required(),
                label: Joi.string().min(2).required(),

                street: Joi.string().min(3).required(),
                area: Joi.string().min(3).required(),
                houseNumber: Joi.number().required(),
                landmark: Joi.string().min(3).required(),

                // Block hospital fields
                buildingName: Joi.forbidden().messages({ 'any.unknown': 'You cannot provide hospital fields for a normal address' }),
                wardNumber: Joi.forbidden().messages({ 'any.unknown': 'You cannot provide hospital fields for a normal address' }),
                wardName: Joi.forbidden().messages({ 'any.unknown': 'You cannot provide hospital fields for a normal address' }),
                bedNumber: Joi.forbidden().messages({ 'any.unknown': 'You cannot provide hospital fields for a normal address' }),
                block: Joi.forbidden().messages({ 'any.unknown': 'You cannot provide hospital fields for a normal address' }),
                floorNumber: Joi.forbidden().messages({ 'any.unknown': 'You cannot provide hospital fields for a normal address' })
            });
        } else if (type === 'hospital') {
            schema = Joi.object({
                type: Joi.string().valid('hospital').required(),
                label: Joi.string().min(2).required(),

                buildingName: Joi.string().min(3).required(),
                wardNumber: Joi.number().required(),
                wardName: Joi.string().min(3).required(),
                bedNumber: Joi.number().required(),
                block: Joi.string().min(1).required(),
                floorNumber: Joi.number().required(),

                // Block normal fields
                street: Joi.forbidden().messages({ 'any.unknown': 'You cannot provide normal fields for a hospital address' }),
                area: Joi.forbidden().messages({ 'any.unknown': 'You cannot provide normal fields for a hospital address' }),
                houseNumber: Joi.forbidden().messages({ 'any.unknown': 'You cannot provide normal fields for a hospital address' }),
                landmark: Joi.forbidden().messages({ 'any.unknown': 'You cannot provide normal fields for a hospital address' })
            });
        }

        // ✅ Step 3: Validate request body
        const { error, value } = schema.validate(req.body);
        if (error) return res.status(400).json({ error: error.details[0].message });

        // ✅ Step 4: Create address object
        const addressData = {
            userId: userId,
            type: value.type,
            label: value.label
        };

        if (type === 'normal') {
            addressData.street = value.street;
            addressData.area = value.area;
            addressData.houseNumber = value.houseNumber;
            addressData.landmark = value.landmark;
        } else if (type === 'hospital') {
            addressData.buildingName = value.buildingName;
            addressData.wardNumber = value.wardNumber;
            addressData.wardName = value.wardName;
            addressData.bedNumber = value.bedNumber;
            addressData.block = value.block;
            addressData.floorNumber = value.floorNumber;
        }

        // ✅ Step 5: Save address
        const newAddress = await Address.create(addressData);

        // ✅ Step 6: Add address to user's address list
        const user = await User.findById(userId);
        user.addresses.push(newAddress._id);
        await user.save();

        return res.status(201).json({
            message: 'New address added successfully',
            address: newAddress
        });

    } catch (error) {
        console.error('Error adding new address:', error.message);
        return res.status(500).json({ error: 'Server error in add address controller' });
    }
};

const deleteUserAccount = async (req, res) => {
    try {
        const userId = req.user._id; 

        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ error: 'User not found' });

        await Address.deleteMany({ userId: userId });

        await User.findByIdAndDelete(userId);

        const options = { httpOnly: true, secure: false, sameSite: 'lax' }; // Use secure: true if HTTPS
        res.clearCookie('accessToken', options);
        res.clearCookie('refreshToken', options);

        return res.status(200).json({ message: 'Your account and all associated addresses have been deleted successfully.' });
    } catch (error) {
        console.error('Error deleting user account:', error.message);
        return res.status(500).json({ error: 'Server error in delete user account controller' });
    }
};


const refreshaccesstoken = async (req, res) => {
    try {
        const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken;

        if (!incomingRefreshToken) {
            return res.status(404).json({ error: 'Refresh token not found' });
        }

        let decodedToken;
        try {
            decodedToken = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET);
        } catch (err) {
            return res.status(401).json({ error: 'Invalid or expired refresh token' });
        }

        const user = await User.findById(decodedToken._id);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        if (user.refreshToken !== incomingRefreshToken) {
            return res.status(401).json({ error: 'Refresh token mismatch or reused' });
        }

        const { accesstoken: newAccessToken, refreshtoken: newRefreshToken } = await generateaccessandrefreshtokens(user._id);

        const options = {
            httpOnly: true,
            secure: true, // should be true in production with HTTPS
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        };

        return res
            .status(200)
            .cookie("accessToken", newAccessToken, { ...options, maxAge: 15 * 60 * 1000 }) // 15 min
            .cookie("refreshToken", newRefreshToken, options)
            .json({
                message: "New access token generated successfully"
            });

    } catch (error) {
        console.error('Error refreshing access token:', error.message);
        return res.status(500).json({ error: "Server error in refresh access token controller" });
    }
};




const getFoodItems = async (req, res) => {
  try {
    const { search, available, foodtypeName, sort } = req.query;

    let filter = {};

    // Search by itemName
    if (search?.trim()) {
      filter.itemName = { $regex: search.trim(), $options: 'i' };
    }

    // Filter by availability
    if (available?.toLowerCase() === 'true') {
      filter.isAvailable = true;
    }

    // Filter by food type name
    if (foodtypeName?.trim()) {
      const type = await foodtype.findOne({ name: foodtypeName.trim() });
      if (!type) {
        return res.status(404).json({ error: 'Food type not found' });
      }
      filter.foodtype = type._id;
    }

    // Sorting logic
    const sortOption = {};
    if (sort === 'lowtohigh') {
      sortOption.price = 1;
    } else if (sort === 'hightolow') {
      sortOption.price = -1;
    }

    const items = await fooditems.find(filter)
      .populate('foodtype', 'name image')
      .sort(sortOption);

    res.status(200).json(items);
  } catch (error) {
    console.error('Error in getFoodItems:', error.message);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};


// just remember dercription part is not yet added in order user must be able to give description if he wants some 
// coustomization in his order

const getUserProfile = async (req, res) => {
  try {
    const userId = req.user._id; // from checkuser middleware

    const user = await User.findById(userId).select('-password -__v');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.status(200).json(user);
  } catch (error) {
    console.error('Error in getUserProfile:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};




const getAllAddresses = async (req, res) => {
  try {
    const userId = req.user._id;

    const addresses = await Address.find({ user: userId }).select('-__v');

    res.status(200).json(addresses);
  } catch (error) {
    console.error('Error in getAllAddresses:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};



const sendEmail = require('../utils/nodemailer.js'); // path to your email file

const placeOrder = async (req, res) => {
  try {
    const userId = req.user._id;
    const { items, addressId } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart items are required' });
    }

    if (!addressId) {
      return res.status(400).json({ error: 'Delivery address is required' });
    }

    // Get user & address details
    const user = await User.findById(userId).populate('addresses');
    const deliveryAddress = user.addresses.find(addr => addr._id.toString() === addressId);
    if (!deliveryAddress) {
      return res.status(404).json({ error: 'Address not found' });
    }

    // Validate items and calculate total
    let totalPrice = 0;
    const itemDetails = [];

    for (const item of items) {
      const food = await fooditems.findById(item.foodItem).populate('foodtype', 'name');
      if (!food) {
        return res.status(404).json({ error: `Food item not found: ${item.foodItem}` });
      }

      const itemTotal = food.price * item.quantity;
      totalPrice += itemTotal;

      itemDetails.push({
        name: food.itemName,
        type: food.foodtype.name,
        quantity: item.quantity,
        price: food.price,
        subtotal: itemTotal
      });
    }

    // Save order
    const newOrder = new Order({
      userId,
      items,
      totalPrice,
      orderStatus: 'pending',
      paymentStatus: 'paid', // COD assumed
      deliveryAddress: addressId
    });

    const savedOrder = await newOrder.save();

    // Update user order history
    await User.findByIdAndUpdate(userId, {
      $push: { orderHistory: savedOrder._id }
    });

    // Send email to owner
    const emailHtml = `
      <h2>New Order Received 📦</h2>
      <h3>User Info:</h3>
      <ul>
        <li><strong>Name:</strong> ${user.name}</li>
        <li><strong>Email:</strong> ${user.email}</li>
        <li><strong>Phone:</strong> ${user.phoneNumber}</li>
      </ul>

      <h3>Delivery Address:</h3>
      <p>${deliveryAddress.house}, ${deliveryAddress.area}, ${deliveryAddress.city}, ${deliveryAddress.state} - ${deliveryAddress.pincode}</p>

      <h3>Order Details:</h3>
      <table border="1" cellpadding="5" cellspacing="0">
        <thead>
          <tr>
            <th>Item</th><th>Type</th><th>Qty</th><th>Price</th><th>Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${itemDetails.map(item => `
            <tr>
              <td>${item.name}</td>
              <td>${item.type}</td>
              <td>${item.quantity}</td>
              <td>₹${item.price}</td>
              <td>₹${item.subtotal}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <h3>Total Price: ₹${totalPrice}</h3>
      <h4>Payment Status: Paid (COD)</h4>
    `;

    await sendEmail({
      to: process.env.OWNER_EMAIL, // set in .env
      subject: '🛒 New Order Placed - FoodDelivery App',
      htmlContent: emailHtml
    });

    res.status(201).json({ message: 'Order placed & email sent successfully', order: savedOrder });
  } catch (error) {
    console.error('Error placing order:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};


const getUserOrders = async (req, res) => {
  try {
    const userId = req.user._id;

    // Get orders sorted by most recent
    const orders = await Order.find({ userId })
      .populate('items.foodItem', 'itemName price imageURL foodtype')
      .populate('items.foodItem.foodtype', 'name')
      .populate('deliveryAddress')
      .sort({ createdAt: -1 });

    res.status(200).json({ orders });
  } catch (error) {
    console.error('Error in getUserOrders:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

module.exports = { register, verifyOTP, login,updateUserProfile,logout,deleteAddress, 
                    addAddress,editAddress };
