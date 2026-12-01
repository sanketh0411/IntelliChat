
const express = require("express");
const router = express.Router();

const {
    registerUser,
    verifyOTP,
    resendOTP,
    loginUser
} = require("../controllers/authController");

// Register user and send OTP
router.post("/register", registerUser);

// Verify email OTP and create account
router.post("/verify-otp", verifyOTP);

// Resend verification OTP
router.post("/resend-otp", resendOTP);

// Login user
router.post("/login", loginUser);

module.exports = router;
