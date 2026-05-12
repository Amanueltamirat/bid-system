import express from'express';
import {protect}  from'../middleware/auth.middleware.js';
const router = express.Router();

// Placeholder for settings routes
router.get('/', protect, async (req, res) => {
  res.json({
    success: true,
    data: {
      profile: {
        fullName: req.user.fullName,
        email: req.user.email,
        department: req.user.department,
        position: req.user.position || ''
      },
      notifications: {
        emailNotifications: true,
        bidSubmitted: true,
        tenderExpiring: true
      }
    }
  });
});

export default router;