import Bidder from '../models/Bidder.js';
/**
 * Blocks bidders from accessing internal-only endpoints.
 * Apply BEFORE the controller handler.
 */
export const blockBidders = (req, res, next) => {
  if (req.user?.role?.toUpperCase() === 'BIDDER') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. This resource is for internal staff only.',
    });
  }
  next();
};

/**
 * Returns true if the current user is a bidder.
 */
export const isBidder = (req) => req.user?.role?.toUpperCase() === 'BIDDER';

/**
 * Returns the Bidder document linked to the logged-in user (or null).
 */
export const getLinkedBidder = async (req) => {
  if (!req.user) return null;
  return Bidder.findOne({
    $or: [
      {user: req.user._id},
      { 'primaryContact.email': req.user.email },
      { 'contactInfo.email': req.user.email },
      { registeredBy: req.user._id },
    ],
  });
};