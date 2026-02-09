const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { User } = require('../models');
const { authenticate } = require('../middleware/auth');
const { sendEmail } = require('../utils/emailService');

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post(
  '/register',
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Name is required')
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters'),
    body('email')
      .isEmail()
      .withMessage('Please provide a valid email')
      .normalizeEmail(),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long'),
    body('role')
      .optional()
      .isIn(['admin', 'vendor', 'customer'])
      .withMessage('Invalid role'),
  ],
  async (req, res) => {
    try {
      // Check for validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      const { name, email, password, role = 'customer' } = req.body;

      // Check if user already exists
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'User already exists with this email',
        });
      }

      // Generate verification token
      const verificationToken = crypto.randomBytes(32).toString('hex');

      // Create user
      const user = await User.create({
        name,
        email,
        password,
        role,
        verificationToken,
      });

      // Generate JWT token
      const token = user.generateAuthToken();

      // Send verification email
      const verificationLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email/${verificationToken}`;
      try {
        await sendEmail(user.email, 'verification', [user.name, verificationLink]);
      } catch (emailError) {
        console.error('Failed to send verification email:', emailError);
        // Don't fail registration if email fails
      }

      // Send welcome email
      try {
        await sendEmail(user.email, 'welcome', [user.name, user.email]);
      } catch (emailError) {
        console.error('Failed to send welcome email:', emailError);
      }

      res.status(201).json({
        success: true,
        message: 'User registered successfully. Please check your email for verification.',
        data: {
          user: {
            id: user._id,
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            isVerified: user.isVerified,
          },
          token,
        },
      });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error during registration',
        error: error.message,
      });
    }
  }
);

// @route   POST /api/auth/login
// @desc    Login user (Email/Password, Remember Me, MFA when enabled)
// @access  Public
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
    body('rememberMe').optional().isBoolean(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      const { email, password, rememberMe } = req.body;

      const user = await User.findOne({ email }).select('+password +mfaEnabled +mfaSecret +mfaMethod');

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password',
        });
      }

      const isPasswordMatch = await user.comparePassword(password);
      if (!isPasswordMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password',
        });
      }

      // If MFA enabled, return requiresMfa and short-lived token for MFA verify step
      if (user.mfaEnabled && user.mfaMethod) {
        const jwt = require('jsonwebtoken');
        const mfaToken = jwt.sign(
          { id: user._id, email: user.email, role: user.role, mfaPending: true },
          process.env.JWT_SECRET,
          { expiresIn: '5m' }
        );
        return res.json({
          success: true,
          requiresMfa: true,
          mfaMethod: user.mfaMethod,
          message: `Please complete ${user.mfaMethod} verification.`,
          data: { mfaToken },
        });
      }

      const expiresIn = rememberMe ? '90d' : (process.env.JWT_EXPIRE || '30d');
      const token = user.generateAuthToken(expiresIn);

      res.json({
        success: true,
        message: 'Login successful',
        data: {
          user: {
            id: user._id,
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            isVerified: user.isVerified,
            profileImage: user.profileImage,
          },
          token,
        },
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error during login',
        error: error.message,
      });
    }
  }
);

// @route   POST /api/auth/forgot-password
// @desc    Request password reset
// @access  Public
router.post(
  '/forgot-password',
  [
    body('email').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  ],
  async (req, res) => {
    try {
      // Check for validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      const { email } = req.body;

      // Find user
      const user = await User.findOne({ email });
      if (!user) {
        // Don't reveal if user exists for security
        return res.json({
          success: true,
          message: 'If an account exists with this email, a password reset link has been sent.',
        });
      }

      // Generate reset token
      const resetToken = crypto.randomBytes(32).toString('hex');
      const resetPasswordExpire = Date.now() + 3600000; // 1 hour

      // Save reset token
      user.resetPasswordToken = resetToken;
      user.resetPasswordExpire = resetPasswordExpire;
      await user.save();

      // Send password reset email
      const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password/${resetToken}`;
      try {
        await sendEmail(user.email, 'passwordReset', [user.name, resetLink]);
      } catch (emailError) {
        console.error('Failed to send password reset email:', emailError);
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;
        await user.save();
        return res.status(500).json({
          success: false,
          message: 'Failed to send password reset email',
        });
      }

      res.json({
        success: true,
        message: 'If an account exists with this email, a password reset link has been sent.',
      });
    } catch (error) {
      console.error('Forgot password error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

// @route   POST /api/auth/reset-password/:token
// @desc    Reset password with token
// @access  Public
router.post(
  '/reset-password/:token',
  [
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long'),
  ],
  async (req, res) => {
    try {
      // Check for validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      const { token } = req.params;
      const { password } = req.body;

      // Find user with valid reset token
      const user = await User.findOne({
        resetPasswordToken: token,
        resetPasswordExpire: { $gt: Date.now() },
      });

      if (!user) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired reset token',
        });
      }

      // Update password
      user.password = password;
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save();

      res.json({
        success: true,
        message: 'Password reset successful. You can now login with your new password.',
      });
    } catch (error) {
      console.error('Reset password error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

// @route   GET /api/auth/verify-email/:token
// @desc    Verify email address
// @access  Public
router.get('/verify-email/:token', async (req, res) => {
  try {
    const { token } = req.params;

    // Find user with verification token
    const user = await User.findOne({ verificationToken: token });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid verification token',
      });
    }

    // Verify user
    user.isVerified = true;
    user.verificationToken = undefined;
    await user.save();

    res.json({
      success: true,
      message: 'Email verified successfully',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          isVerified: user.isVerified,
        },
      },
    });
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
});

// @route   POST /api/auth/mfa/verify-login
// @desc    After login when MFA enabled: verify OTP/TOTP and return full token
// @access  Public
router.post(
  '/mfa/verify-login',
  [
    body('mfaToken').notEmpty().withMessage('MFA token required'),
    body('code').notEmpty().withMessage('Verification code required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }
      const jwt = require('jsonwebtoken');
      const { mfaToken, code } = req.body;
      let decoded;
      try {
        decoded = jwt.verify(mfaToken, process.env.JWT_SECRET);
      } catch (e) {
        return res.status(401).json({ success: false, message: 'Session expired. Please login again.' });
      }
      if (!decoded.mfaPending) {
        return res.status(400).json({ success: false, message: 'Invalid token.' });
      }
      const user = await User.findById(decoded.id).select('+mfaSecret +emailOtp +emailOtpExpire +phoneOtp +phoneOtpExpire');
      if (!user || !user.mfaEnabled) {
        return res.status(400).json({ success: false, message: 'Invalid request.' });
      }
      let valid = false;
      if (user.mfaMethod === 'email' && user.emailOtp && user.emailOtpExpire > new Date()) {
        valid = user.emailOtp === code;
        if (valid) {
          user.emailOtp = undefined;
          user.emailOtpExpire = undefined;
          await user.save();
        }
      }
      if (user.mfaMethod === 'authenticator' && user.mfaSecret) {
        try {
          const speakeasy = require('speakeasy');
          valid = speakeasy.totp.verify({ secret: user.mfaSecret, encoding: 'base32', token: code });
        } catch (e) {
          valid = false;
        }
      }
      if (user.mfaMethod === 'sms' && user.phoneOtp && user.phoneOtpExpire > new Date()) {
        valid = user.phoneOtp === code;
        if (valid) {
          user.phoneOtp = undefined;
          user.phoneOtpExpire = undefined;
          await user.save();
        }
      }
      if (!valid) {
        return res.status(400).json({ success: false, message: 'Invalid verification code.' });
      }
      const token = user.generateAuthToken();
      res.json({
        success: true,
        message: 'Login successful',
        data: {
          user: {
            id: user._id,
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            isVerified: user.isVerified,
            profileImage: user.profileImage,
          },
          token,
        },
      });
    } catch (err) {
      console.error('MFA verify login error:', err);
      res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
  }
);

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      data: {
        user: {
          id: user._id,
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          profileImage: user.profileImage,
          isVerified: user.isVerified,
          phone: user.phone,
          countryCode: user.countryCode,
          phoneVerified: user.phoneVerified,
          mfaEnabled: user.mfaEnabled,
          mfaMethod: user.mfaMethod,
          createdAt: user.createdAt,
        },
      },
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
});

module.exports = router;

