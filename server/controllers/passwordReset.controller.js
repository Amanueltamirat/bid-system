import crypto from 'crypto'
import User from '../models/User.js';
import notificationService from '../services/notification.service.js';

/* ── POST /api/auth/forgot-password ── */
export const forgotPassword = async (req, res) => {
  try {
    const email = req.body.email?.toLowerCase().trim();
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    /* ── Always return same response (prevent email enumeration) ── */
    const standardResponse = {
      success: true,
      message: 'If an account exists with that email, a reset link has been sent.',
    };

    const user = await User.findOne({ email });

    if (!user) {
      console.log(`Password reset requested for unknown email: ${email}`);
      return res.json(standardResponse);
    }

    /* ── Generate token ── */
    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.passwordResetToken = hashedToken;
    user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000); // 30 min
    user.passwordResetUsed = false;
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${rawToken}`;

    /* ── Send email ── */
    notificationService
      .sendPasswordReset(user.email, {
        name: user.fullName,
        resetUrl,
        expiresInMinutes: 30,
      })
      .catch(err => console.error('Reset email failed:', err.message));

    console.log(`📧 Password reset email queued for ${email}`);

    res.json(standardResponse);
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

/* ── POST /api/auth/reset-password/:token ── */
export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!token) return res.status(400).json({ success: false, message: 'Token is required' });
    if (!password || password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
    }

    /* ── Hash provided token and find user ── */
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
      passwordResetUsed: { $ne: true },
    }).select('+passwordResetToken +passwordResetExpires +passwordResetUsed');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Reset link is invalid or has expired. Please request a new one.',
      });
    }

    /* ── Update password (pre-save hook hashes it) ── */
    user.password = password;
    user.passwordChangedAt = new Date();
    user.passwordResetUsed = true;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    /* ── Optional: notify by email ── */
    notificationService
      .sendPasswordChanged(user.email, { name: user.fullName })
      .catch(err => console.error('Password-changed email failed:', err.message));

    console.log(`🔐 Password reset successful for ${user.email}`);

    res.json({
      success: true,
      message: 'Password reset successfully. You can now log in.',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ success: false, message: 'Failed to reset password' });
  }
};

/* ── GET /api/auth/verify-reset-token/:token ── */
export const verifyResetToken = async (req, res) => {
  try {
    const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
      passwordResetUsed: { $ne: true },
    });

    if (!user) {
      return res.status(400).json({ success: false, valid: false, message: 'Invalid or expired token' });
    }

    res.json({ success: true, valid: true, email: user.email });
  } catch (error) {
    res.status(500).json({ success: false, valid: false, message: error.message });
  }
};