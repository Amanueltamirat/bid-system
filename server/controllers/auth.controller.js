import User from '../models/User.js';
import jwt from 'jsonwebtoken';

const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    process.env.JWT_SECRET || 'fallback_secret',
    { expiresIn: '7d' }
  );
};

// Login user
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }


    const user = await User.findOne({ email }).select('+password');


      if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }     

       if (user.approvalStatus === 'PENDING') {
          return res.status(403).json({
            success: false,
            code: 'PENDING_APPROVAL',
            message: 'Your application is still under review. You will receive an email once approved.',
          });
        }

        if (user.approvalStatus === 'REJECTED') {
          return res.status(403).json({
            success: false,
            code: 'APPLICATION_REJECTED',
            message: `Your application was rejected. Reason: ${user.approvalNotes || 'Not specified'}`,
          });
        }

        if (!user.isActive) {
          return res.status(403).json({
            success: false,
            code: 'ACCOUNT_INACTIVE',
            message: 'Your account is inactive. Please contact support.',
          });
        }

    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const token = generateToken(user);
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      data: {
        token,
        user: {
          id: user._id,
          employeeId: user.employeeId,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          department: user.department,
          permissions: user.permissions
        }
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login'
    });
  }
};

// Get current user
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        id: user._id,
        employeeId: user.employeeId,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        department: user.department,
        permissions: user.permissions,
        preferences: user.preferences
      }
    });
  } catch (error) {
    console.error('GetMe error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// Logout user
export const logout = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};