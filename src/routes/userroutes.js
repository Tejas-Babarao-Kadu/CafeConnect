const express = require('express');
const router = express.Router();
const usercontroller  = require('../controllers/usercontroller.js');
const {checkuser} = require('../middlewares/auth.js');


router.post('/register', usercontroller.register);
router.post('/verify-otp', usercontroller.verifyOTP);
router.post('/login', usercontroller.login);
router.put('/update-profile',checkuser, usercontroller.updateUserProfile);
router.post('/logout',checkuser,usercontroller.logout);
router.delete('/delete-address/:addressId',checkuser, usercontroller.deleteAddress);
router.put('/edit-address/:addressId',checkuser, usercontroller.editAddress);
router.post('/add-address',checkuser, usercontroller.addAddress);



module.exports = router