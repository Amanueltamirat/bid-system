    import express from'express';
    import { login, getMe, logout } from'../controllers/auth.controller.js';
    import {protect}  from'../middleware/auth.middleware.js';
    import rateLimit from 'express-rate-limit'
    import { bidderSignup } from '../controllers/bidderSignup.controller.js';
    import { uploadBidDoc } from '../config/cloudinary.js';
    import { forgotPassword, resetPassword, verifyResetToken } from '../controllers/passwordReset.controller.js';

    const router = express.Router();
    const signUpLimiter = rateLimit({
        windowMs: 60*60*1000,
        max:5,
        message:'Too many signup attempts. Please try again later'
    });

    const forgotLimiter = rateLimit({
        windowMs:15*60*1000,
        max:5,
        message:'Too many password reset attempts. Try again later'
    })

    router.post('/login', login);
    router.get('/me', protect, getMe);
    router.post('/logout', protect, logout);
    router.post(
        '/bidder-signup', 
        signUpLimiter, 
        uploadBidDoc.array('document', 10),
        bidderSignup
    )

    router.post('/forgot-password', forgotLimiter, forgotPassword);
    router.post('/reset-password/:token', resetPassword);
    router.get('/verify-reset-token/:token', verifyResetToken);

    export default router;