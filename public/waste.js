// controller/authController.js (or wherever register is)
const Joi = require('joi');
const {  generateRandomString, hashPassword, encryptOTP, decryptOTP, encryptData, decryptData, generateOTP} = require('../utils/authUtils.js');
const Address = require('../models/address.js');
const User = require('../models/user.js');
const sendEmail = require('../utils/nodemailer.js')

const register = async (req, res) => {
  try {
    const { name, password, phoneNumber, email, addresses } = req.body;

    // Joi schema as shown above...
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
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    // Check existing user
    const existingUser = await User.findOne({ email: value.email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email ID is already registered' });
    }
     const hashedPassword = await hashPassword(value.password);


//        const newUser = await User.create({
//       name: value.name,
//       password: hashedPassword,
//       phoneNumber: value.phoneNumber,
//       email: value.email,
    
//     });
   
//     // Create Address docs
//     const savedAddresses = [];
     
//     for (const addr of value.addresses) {
//       const data = { userId: newUser._id, type: addr.type };
//       if (addr.type === 'normal') {
//         data.street = addr.street;
//         data.area = addr.area;
//         data.houseNumber = addr.houseNumber;
//         data.landmark = addr.landmark;
//       } else {
//         data.buildingName = addr.buildingName;
//         data.wardNumber = addr.wardNumber;
//         data.wardName = addr.wardName;
//         data.bedNumber = addr.bedNumber;
//         data.block = addr.block;
//         data.floorNumber = addr.floorNumber;
//       }
//       const created = await Address.create(data);
//       savedAddresses.push(created);
//     }
  

//        const userData = {
//     name: value.name,
//     password: hashedPassword,
//     phoneNumber: value.phoneNumber,
//     email: value.email,
//     addresses: newUser.addresses ,  // This should be an array of Address IDs you saved
//     status: 'userauth'
// };


//             const encryptedUserData = encryptData(userData);
//         res.cookie('tempUserRegistrationData', encryptedUserData, {
//             httpOnly: false, 
//             secure: false, 
//             sameSite: 'lax', 
//             maxAge: 24 * 60 * 60 * 1000, 
//             path: '/'
//         });


//          newUser.addresses = savedAddresses.map(a => a._id);
//     // await newUser.save();


const otp = generateOTP(6);

   await sendEmail({
            role: 'user',
            to: value.email,
            subject: 'Your Registration OTP',
            textContent: `Hello ${value.name},\n\nYour OTP is: ${otp}\n\nPlease use this to complete your registration.\n\nBest regards,\nGarbage Management Team`,
            htmlContent: `<p>Hello ${value.name},</p><p>Your OTP is: <strong>${otp}</strong></p><p>Please use this to complete your registration.</p><p>Best regards,<br>food delivery team</p>`
        });

        res.status(200).json({
            message: 'OTP sent to your email. Please verify at /api/user/verify-otp',
            nextStep: '/api/user/verify-otp'
        });


        //  return res.status(201).json({ message: 'User registered successfully', user: newUser });


    } catch (error) {
        console.error('Registration error:', error.message);
        res.status(500).json({ error: 'Server error in catch part' });
    }
};





const verifyOTP = async (req, res) => {
    try {
        const { otp } = req.body;

        // Validate OTP format
        const schema = Joi.object({
            otp: Joi.string().length(6).pattern(/^\d+$/).required().messages({
                'string.length': 'OTP must be exactly 6 digits',
                'string.pattern.base': 'OTP must contain only digits',
                'any.required': 'OTP is required'
            })
        });

        const { error } = schema.validate({ otp });
        if (error) {
            return res.status(400).json({ error: error.details[0].message });
        }

        // // Decrypt OTP from cookie
        // const encryptedOTP = req.cookies.tempUserOTP;
        // if (!encryptedOTP) {
        //     return res.status(400).json({ error: 'OTP not found or expired. Please restart registration' });
        // }

        // const decryptedOTP = decryptOTP(encryptedOTP);

        // // Check if OTP matches
        // if (otp !== decryptedOTP) {
        //     return res.status(400).json({ error: 'Invalid OTP' });
        // }

        // // Get temporary user data from request
        // const tempUserData = req.tempUserData; // Assuming you have stored this during registration

        // // Generate unique user ID (example)
        // const [emailPrefix] = tempUserData.email.split('@');
        // const randomStr = generateRandomString(5); // Example function to generate random string
        // const userId = `${emailPrefix}${randomStr}`;

        // // Hash password before saving (if needed)
        // // const hashedPassword = await hashPassword(tempUserData.password);

        // // Create new user in database
        // const newUser = new User({
        //     name: tempUserData.name,
        //     password: hashedPassword,
        //     phoneNumber: tempUserData.phoneNumber,
        //     email: tempUserData.email,
        //     // Additional fields as needed
        // });

        // await newUser.save();

        // // Generate JWT token for authentication
        // const token = jwt.sign(
        //     { id: newUser._id, email: newUser.email },
        //     process.env.JWT_SECRET,
        //     { expiresIn: '1h' }
        // );

        // // Send registration success email
        // // await sendEmail({
        // //     role: 'user',
        // //     to: newUser.email,
        // //     subject: 'Registration Successful',
        // //     textContent: `Hello ${newUser.name},\n\nYour registration is successful!\nYour User ID is: ${newUser.id}\nUse this ID to log in.\n\nBest regards,\nYour App Team`,
        // //     htmlContent: `<p>Hello ${newUser.name},</p><p>Your registration is successful!</p><p>Your User ID is: <strong>${newUser.id}</strong></p><p>Use this ID to log in.</p><p>Best regards,<br>Your App Team</p>`
        // // });

        // // Clear temporary cookies
        // res.clearCookie('tempUserOTP');



        // Read encrypted OTP cookie
const encryptedOTP = req.cookies.tempUserOTP;
if (!encryptedOTP) {
  return res.status(400).json({ error: 'OTP not found or expired. Please restart registration' });
}


const decryptedOTP = decryptOTP(encryptedOTP);
if (otp !== decryptedOTP) {
  return res.status(400).json({ error: 'Invalid OTP' });
}

// Read encrypted user data cookie
const encryptedUserData = req.cookies.tempUserRegistrationData;
if (!encryptedUserData) {
  return res.status(400).json({ error: 'Registration data not found or expired. Please restart registration' });
}


const tempUserData = decryptData(encryptedUserData);
// Now create the User and Address docs
const newUser = new User({
  name: tempUserData.name,
  password: tempUserData.password,
  phoneNumber: tempUserData.phoneNumber,
  email: tempUserData.email,
  // other fields if any
});


await newUser.save();
// Then create addresses linked to newUser._id
const savedAddresses = [];
for (const addr of tempUserData.addresses) {
  const data = { userId: newUser._id, type: addr.type };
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


// Update user with addresses array if your schema holds it
newUser.addresses = savedAddresses;
await newUser.save();
// Clear temp cookies
res.clearCookie('tempUserOTP', { path: '/' });
res.clearCookie('tempUserRegistrationData', { path: '/' });
// Proceed to issue JWT, etc.


        // Respond with success message and user data
        res.status(201).json({
            message: 'Registration successful. Redirecting to profile page',
            nextStep: '/api/user/dashboard',
            user: {
                id: newUser.id,
                name: newUser.name,
                email: newUser.email,
                // Additional fields as needed
            },
            token
        });

    } catch (error) {
        console.error('OTP verification error:', error.message);
        res.status(500).json({ error: 'Server error in ctach part' });
        console.log(req.cookies);

    }
};







module.exports = { register ,verifyOTP };
