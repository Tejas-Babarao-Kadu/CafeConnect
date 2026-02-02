const express = require('express');
const router = express.Router();
const ownercontroller = require('../controllers/ownercontroller.js');
const {ownercheck} = require('../middlewares/auth.js');
const upload = require('../utils/multer.js');






router.post('/register', ownercontroller.register);
router.post('/verify-otp', ownercontroller.verifyOTP);
router.post('/login', ownercontroller.loginOwner);
router.post('/refresh-token', ownercontroller.refreshaccesstoken);
router.put('/cafe-status', ownercheck, ownercontroller.cafestatus);

router.post('/add-food-type', ownercheck, upload.single('image'), ownercontroller.addFoodType);
router.post('/add-food-item', ownercheck, upload.single('image'), ownercontroller.addFoodItem);

// router.delete('/delete-food-type/:foodTypeId', ownercheck, ownercontroller.deleteFoodType);
// router.delete('/delete-food-item/:foodItemId', ownercheck, ownercontroller.deleteFoodItem);




module.exports = router