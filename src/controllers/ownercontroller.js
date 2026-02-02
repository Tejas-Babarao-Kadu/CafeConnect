 
 const bcrypt = require('bcrypt');
 const Joi = require('joi');
 const { generateRandomString, hashPassword,  generateOTP } = require('../utils/authUtils.js');
 const fooditems = require('../models/fooditem.js');
 const Owner = require('../models/owner.js');
 const sendEmail = require('../utils/nodemailer.js');
 const jwt = require('jsonwebtoken');
 const Cafe = require('../models/fooditem.js');
 const foodtype = require('../models/typeoffoods.js');
 const Order = require('../models/order.js');
 const User = require('../models/user.js');
const Address = require('../models/address.js');
 const { setupWebSocket } = require('../websocket');


 const generateaccessandrefreshtokens = async (_id) => { 
     try {
         const ownerintokens = await Owner.findById(_id);
 
         const accesstoken = ownerintokens.generateAccessToken();
         const refreshtoken = ownerintokens.generateRefreshToken();
 
         ownerintokens.refreshtoken = refreshtoken;
         await ownerintokens.save({ validateBeforeSave: false });
 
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
 
 
     email: Joi.string()
         .email({ tlds: { allow: false } })
         .required()
         .messages({
             'string.email': 'Invalid email format',
             'any.required': 'Email ID is required'
         }),
 
 });
         const { error, value } = schema.validate({ name, password, email });
         if (error) return res.status(400).json({ error: error.details[0].message });

              const ownerCount = await Owner.countDocuments({ role: 'owner' });

        if (ownerCount >= 1) {
            return res.status(400).json({ message: 'Owner registration limit reached. Only 2 owners allowed.' });
        }
 
         const existingOwner = await Owner.findOne({ email: value.email });
         if (existingOwner) return res.status(400).json({ error: 'Email ID is already registered' });
 
         const hashedPassword = await hashPassword(value.password);
         const otp = generateOTP(6);
      
 
         const ownerData = {
             name: value.name,
             password: hashedPassword,
             email: value.email,
             
         };
 
         res.cookie('tempOwnerOTP', otp, {
             httpOnly: true,
             secure: false,
             sameSite: 'lax',
             maxAge: 5 * 60 * 1000,
             path: '/'
         });
 
         res.cookie('tempOwnerRegistrationData', ownerData, {
             httpOnly: true,
             secure: false,
             sameSite: 'lax',
             maxAge: 10 * 60 * 1000,
             path: '/'
         });
 
         await sendEmail({
             role: 'owner',
             to: value.email,
             subject: 'Your Registration OTP',
             textContent: `Hello ${value.name},\n\nYour OTP is: ${otp}\n\nPlease use this to complete your registration.\n\nBest regards,\nFood Delivery Team`,
             htmlContent: `<p>Hello ${value.name},</p><p>Your OTP is: <strong>${otp}</strong></p><p>Please use this to complete your registration.</p><p>Best regards,<br>Food Delivery Team</p>`
         });
 
         res.status(200).json({
          message: 'OTP sent to your email. Please verify at /api/owner/verify-otp',
            nextStep: '/api/owner/verify-otp'

         });
 
     } catch (error) {
         console.error('Registration error:', error.message);
         res.status(500).json({ error: 'Server error' });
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
 
         const storedOTP = req.cookies.tempOwnerOTP;
         if (!storedOTP) return res.status(400).json({ error: 'OTP not found or expired. Please restart registration.' });
 
         if (otp !== storedOTP) return res.status(400).json({ error: 'Invalid OTP' });
 
         const ownerDataCookie = req.cookies.tempOwnerRegistrationData;
         if (!ownerDataCookie) return res.status(400).json({ error: 'Registration data not found or expired. Please restart registration.' });
 
        const tempOwnerData = req.cookies.tempOwnerRegistrationData;

 
         const newOwner = new Owner({
             name: tempOwnerData.name,
             password: tempOwnerData.password,
             email: tempOwnerData.email
         });
 
         // await newUser.save();
         await newOwner.save();
 
         res.clearCookie('tempOwnerOTP', { path: '/' });
         res.clearCookie('tempOwnerRegistrationData', { path: '/' });
 
         const {accesstoken,refreshtoken} = await generateaccessandrefreshtokens(newOwner._id)
         const registeredowner = await Owner.findById(newOwner._id).select("-password -refreshtoken");

 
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
         nextStep: '/api/owner/dashboard',
         owner: { id: registeredowner._id, name: registeredowner.name, email: registeredowner.email }
     });
 
 
 
 
     } catch (error) {
         console.error('OTP verification error:', error.message);
         res.status(500).json({ error: 'Server error in verifyotp controller for owner catch' });
         console.log('Cookies:', req.cookies);
     }
 };
 
const loginOwner = async (req, res) => {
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

        const owner = await Owner.findOne({ email });
        if (!owner) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const isMatch = await bcrypt.compare(password, owner.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const { accesstoken, refreshtoken } = await generateaccessandrefreshtokens(owner._id);

        const options = {
            httpOnly: true,
            secure: false, // 👉 set to true in production if using HTTPS
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days for refresh token
        };

        return res
            .status(200)
            .cookie('accessToken', accesstoken, { ...options, maxAge: 15 * 60 * 1000 }) // 15 min for access token
            .cookie('refreshToken', refreshtoken, options) // 7 days for refresh token
            .json({
                message: 'Login successful. Redirecting to owner dashboard.',
                nextStep: '/api/owner/dashboard',
                owner: { id: owner._id, name: owner.name, email: owner.email }
            });

    } catch (error) {
        console.error('Owner login error:', error.message);
        res.status(500).json({ error: 'Server error in login controller catch of owner' });
    }
};



const cafestatus = async (req, res) =>{
    const {isopen} = req.body;
    try {
        let cafe = await Cafe.findOne();

        if(!cafe){
         cafe = await Cafe.create({isCafeOpen: isopen});
        }
        else{
            cafe.isCafeOpen = isopen;
            await cafe.save();
        }

         res.json({ message: `Cafe status updated to ${isOpen ? 'open' : 'closed'}` });
        
    } catch (error) {
          console.error('cafe status update error error:', error.message);
        res.status(500).json({ error: 'Server error in cafestatus controller catch of owner' });
        
    }
} ;

const addFoodType = async (req, res) => {
    try {
        const { name } = req.body;

        const schema = Joi.object({
            name: Joi.string().required().messages({
                'any.required': 'Food type name is required'
            })
        });

        const { error } = schema.validate({ name });
        if (error) return res.status(400).json({ error: error.details[0].message });

        if (!req.file) {
            return res.status(400).json({ error: 'Image file is required' });
        }

        const existingType = await foodtype.findOne({ name });
        if (existingType) return res.status(400).json({ error: 'Food type already exists' });

        const imageURL = `/uploads/${req.file.filename}`; // Path to access the image

        const newType = await foodtype.create({ name, imageURL });

        res.status(201).json({ message: 'Food type added successfully', foodType: newType });
    } catch (error) {
        console.error('Add food type error:', error.message);
        res.status(500).json({ error: 'Server error in addFoodType controller' });
    }
};



const addFoodItem = async (req, res) => {
    try {
        const { itemName, price, description, foodtypeId } = req.body;

        const schema = Joi.object({
            itemName: Joi.string().required().messages({
                'any.required': 'Item name is required'
            }),
            price: Joi.number().required().messages({
                'any.required': 'Price is required'
            }),
            description: Joi.string().allow(''),
            foodtypeId: Joi.string().required().messages({
                'any.required': 'Food type ID is required'
            })
        });

        const { error } = schema.validate({ itemName, price, description, foodtypeId });
        if (error) return res.status(400).json({ error: error.details[0].message });

        const typeExists = await foodtype.findById(foodtypeId);
        if (!typeExists) return res.status(400).json({ error: 'Food type not found' });

        if (!req.file) {
            return res.status(400).json({ error: 'Image file is required' });
        }

        const imageURL = `/uploads/${req.file.filename}`;

        const newFoodItem = await fooditems.create({
            itemName,
            price,
            description,
            foodtype: foodtypeId,
            imageURL
        });

        res.status(201).json({ message: 'Food item added successfully', foodItem: newFoodItem });
    } catch (error) {
        console.error('Add food item error:', error.message);
        res.status(500).json({ error: 'Server error in addFoodItem controller' });
    }
};

const deleteOwnerAccount = async (req, res) => {
    try {
        const ownerId = req.owner._id; // Make sure your authentication middleware attaches `owner` to req

        // Step 1: Find the owner
        const owner = await Owner.findById(ownerId);
        if (!owner) return res.status(404).json({ error: 'Owner not found' });

        // Optional: If you want to also delete owner's food items and types, handle it here.

        // Step 2: Delete the owner account
        await Owner.findByIdAndDelete(ownerId);

        // Step 3: Clear cookies
        const options = {
            httpOnly: true,
            secure: true, // Should be true if using HTTPS
            sameSite: 'lax'
        };

        return res
            .status(200)
            .clearCookie('accessToken', options)
            .clearCookie('refreshToken', options)
            .json({ message: 'Owner account deleted successfully' });

    } catch (error) {
        console.error('Error deleting owner account:', error.message);
        return res.status(500).json({ error: 'Server error in delete owner account controller' });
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

        const owner = await Owner.findById(decodedToken._id);
        if (!owner) {
            return res.status(404).json({ error: 'User not found' });
        }

        if (owner.refreshToken !== incomingRefreshToken) {
            return res.status(401).json({ error: 'Refresh token mismatch or reused' });
        }

        const { accesstoken: newAccessToken, refreshtoken: newRefreshToken } = await generateaccessandrefreshtokens(owner._id);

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

const deleteFoodItem = async (req, res) => {
    try {
        const foodItemId = req.params.id;

        const item = await fooditems.findById(foodItemId);
        if (!item) return res.status(404).json({ error: 'Food item not found' });

        await fooditems.findByIdAndDelete(foodItemId);

        res.status(200).json({ message: 'Food item deleted successfully' });
    } catch (error) {
        console.error('Delete food item error:', error.message);
        res.status(500).json({ error: 'Server error in deleteFoodItem controller' });
    }
};


const deleteFoodType = async (req, res) => {
    try {
        const foodTypeId = req.params.id;

        // Check if any food items are using this type
        const itemsWithThisType = await fooditems.findOne({ foodtype: foodTypeId });

        if (itemsWithThisType) {
            return res.status(400).json({
                error: 'Cannot delete this food type. It is associated with existing food items.'
            });
        }

        const type = await foodtype.findById(foodTypeId);
        if (!type) return res.status(404).json({ error: 'Food type not found' });

        await foodtype.findByIdAndDelete(foodTypeId);

        res.status(200).json({ message: 'Food type deleted successfully' });
    } catch (error) {
        console.error('Delete food type error:', error.message);
        res.status(500).json({ error: 'Server error in deleteFoodType controller' });
    }
};


const fs = require('fs');
const path = require('path');

const editFoodType = async (req, res) => {
    try {
        const foodTypeId = req.params.id;
        const { name } = req.body;

        const schema = Joi.object({
            name: Joi.string().required().messages({
                'any.required': 'Food type name is required'
            })
        });

        const { error } = schema.validate({ name });
        if (error) return res.status(400).json({ error: error.details[0].message });

        const foodType = await foodtype.findById(foodTypeId);
        if (!foodType) return res.status(404).json({ error: 'Food type not found' });

        // Check for name conflict with other food types
        const existingType = await foodtype.findOne({ name, _id: { $ne: foodTypeId } });
        if (existingType) return res.status(400).json({ error: 'Another food type with this name already exists' });

        foodType.name = name;

        // If a new image is uploaded, delete old one and set new one
        if (req.file) {
            const newImageURL = `/uploads/${req.file.filename}`;

            // Delete old image
            if (foodType.imageURL) {
                const oldImagePath = path.join(__dirname, '..', foodType.imageURL);
                fs.unlink(oldImagePath, (err) => {
                    if (err) {
                        console.warn('Failed to delete old image:', err.message);
                    }
                });
            }

            foodType.imageURL = newImageURL;
        }

        await foodType.save();

        res.status(200).json({ message: 'Food type updated successfully', foodType });

    } catch (error) {
        console.error('Edit food type error:', error.message);
        res.status(500).json({ error: 'Server error in editFoodType controller' });
    }
};

 

const editFoodItemAvailability = async (req, res) => {
    try {
        const foodItemId = req.params.id;
        const { isAvailable } = req.body;

        const schema = Joi.object({
            isAvailable: Joi.boolean().required().messages({
                'any.required': 'Availability status is required',
                'boolean.base': 'Availability must be true or false'
            })
        });

        const { error } = schema.validate({ isAvailable });
        if (error) return res.status(400).json({ error: error.details[0].message });

        const foodItem = await fooditems.findById(foodItemId);
        if (!foodItem) return res.status(404).json({ error: 'Food item not found' });

        foodItem.isAvailable = isAvailable;
        await foodItem.save();

        res.status(200).json({ message: 'Food item availability updated successfully', foodItem });
    } catch (error) {
        console.error('Edit food item availability error:', error.message);
        res.status(500).json({ error: 'Server error in editFoodItemAvailability controller' });
    }
};




const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .populate('userId', 'name email phoneNumber')
      .populate('items.foodItem', 'itemName imageURL price')
      .populate('deliveryAddress');

    res.status(200).json({ orders });
  } catch (error) {
    console.error('Error in getAllOrders:', error.message);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

// ✅ Get full order + user details by ID
const getOrderDetails = async (req, res) => {
  try {
    const orderId = req.params.id;

    const order = await Order.findById(orderId)
      .populate('userId', '-password -refreshToken')
      .populate('items.foodItem', 'itemName price imageURL foodtype')
      .populate('deliveryAddress');

    if (!order) return res.status(404).json({ error: 'Order not found' });

    res.status(200).json({ order });
  } catch (error) {
    console.error('Error in getOrderDetails:', error.message);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

// ✅ Update order status + notify user
const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { newStatus } = req.body;

    const allowedStatuses = ['accepted', 'preparing', 'completed'];
    if (!allowedStatuses.includes(newStatus)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const order = await Order.findById(orderId).populate('userId deliveryAddress');
    if (!order) return res.status(404).json({ error: 'Order not found' });

    order.orderStatus = newStatus;
    await order.save();

    // 🔄 Send real-time update to user (WebSocket)
    if (setupWebSocket?.sendMessage) {
      setupWebSocket.sendMessage('user', order.userId._id.toString(), 'orderStatusUpdate', {
        orderId: order._id,
        newStatus
      });
    }

    // 📧 Send email on final delivery
    if (newStatus === 'completed') {
      await sendEmail({
        to: order.userId.email,
        subject: '🎉 Your Order has been Delivered!',
        htmlContent: `<h3>Hi ${order.userId.name},</h3><p>Your order <strong>#${order._id}</strong> has been delivered successfully.</p><p>Thank you for ordering with us!</p>`
      });
    }

    res.status(200).json({ message: 'Order status updated successfully', updatedStatus: newStatus });
  } catch (error) {
    console.error('Error in updateOrderStatus:', error.message);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};




 module.exports = {register, verifyOTP, loginOwner, refreshaccesstoken,editFoodItemAvailability,
     deleteOwnerAccount, addFoodItem, addFoodType, cafestatus, deleteFoodItem ,
    editFoodType, deleteFoodType};





    //set delivery limit and cost controller is still not made 