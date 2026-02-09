/**
 * Vendor registration (multi-step) and OTP verification.
 * Routes: send-otp, verify-email-otp, vendor/register (step 1-5)
 */
const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { User, Vendor } = require('../models');
const { sendEmail } = require('../utils/emailService');
const jwt = require('jsonwebtoken');

const OTP_EXPIRE_MS = 10 * 60 * 1000; // 10 minutes
const OTP_LENGTH = 6;

// Helper: generate numeric OTP
function generateOtp() {
  return crypto.randomInt(100000, 999999).toString();
}

// @route   POST /api/auth/send-otp
// @desc    Send OTP to email (for vendor registration or MFA)
// @access  Public
router.post(
  '/send-otp',
  [
    body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
    body('purpose').optional().isString(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }
      const { email, purpose = 'verification' } = req.body;
      const user = await User.findOne({ email }).select('+emailOtp +emailOtpExpire');
      if (!user) {
        return res.status(404).json({ success: false, message: 'No account found with this email.' });
      }
      const otp = generateOtp();
      user.emailOtp = otp;
      user.emailOtpExpire = new Date(Date.now() + OTP_EXPIRE_MS);
      await user.save();
      try {
        await sendEmail(user.email, 'otp', [user.name, otp, purpose]);
      } catch (e) {
        console.error('Send OTP email error:', e);
        return res.status(500).json({ success: false, message: 'Failed to send OTP email.' });
      }
      res.json({ success: true, message: 'OTP sent to your email.' });
    } catch (err) {
      console.error('Send OTP error:', err);
      res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
  }
);

// @route   POST /api/auth/verify-email-otp
// @desc    Verify email OTP (vendor registration or login MFA)
// @access  Public
router.post(
  '/verify-email-otp',
  [
    body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
    body('otp').isLength({ min: OTP_LENGTH, max: OTP_LENGTH }).withMessage('OTP must be 6 digits'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }
      const { email, otp } = req.body;
      const user = await User.findOne({ email }).select('+emailOtp +emailOtpExpire');
      if (!user) {
        return res.status(404).json({ success: false, message: 'No account found.' });
      }
      if (!user.emailOtp || !user.emailOtpExpire || user.emailOtpExpire < new Date()) {
        return res.status(400).json({ success: false, message: 'OTP expired. Please request a new one.' });
      }
      if (user.emailOtp !== otp) {
        return res.status(400).json({ success: false, message: 'Invalid OTP.' });
      }
      user.emailOtp = undefined;
      user.emailOtpExpire = undefined;
      user.isVerified = true;
      await user.save();
      const token = user.generateAuthToken();
      res.json({
        success: true,
        message: 'Email verified.',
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
    } catch (err) {
      console.error('Verify OTP error:', err);
      res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
  }
);

// @route   POST /api/auth/vendor/register
// @desc    Vendor registration: step 1 (personal + send OTP), step 2 (verify OTP), step 3 (business), step 4 (documents), step 5 (store + terms)
// @access  Public
router.post(
  '/vendor/register',
  [
    body('step').isInt({ min: 1, max: 5 }).withMessage('Step must be 1-5'),
    body('name').optional().trim().isLength({ min: 2, max: 100 }),
    body('email').optional().isEmail().normalizeEmail(),
    body('password').optional().isLength({ min: 6 }),
    body('phone').optional().trim(),
    body('countryCode').optional().trim(),
    body('otp').optional().isString(),
    body('businessName').optional().trim(),
    body('businessType').optional().isIn(['sole_proprietorship', 'llc', 'corporation', 'partnership', 'other']),
    body('businessEmail').optional().isEmail().normalizeEmail(),
    body('businessDescription').optional().trim(),
    body('businessRegistrationNumber').optional().trim(),
    body('taxId').optional().trim(),
    body('yearOfEstablishment').optional().isInt({ min: 1900, max: new Date().getFullYear() }),
    body('address').optional().trim(),
    body('city').optional().trim(),
    body('state').optional().trim(),
    body('country').optional().trim(),
    body('postalCode').optional().trim(),
    body('businessDocuments').optional().isObject(),
    body('bankDetails').optional().isObject(),
    body('logo').optional().trim(),
    body('banner').optional().trim(),
    body('category').optional().isArray(),
    body('specialization').optional().trim(),
    body('shippingPolicy').optional().trim(),
    body('returnRefundPolicy').optional().trim(),
    body('termsAccepted').optional().isObject(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }
      const step = parseInt(req.body.step, 10);

      // Step 1: Personal info -> create User (vendor), send OTP
      if (step === 1) {
        const { name, email, password, phone, countryCode } = req.body;
        if (!name || !email || !password) {
          return res.status(400).json({ success: false, message: 'Name, email and password are required.' });
        }
        const existing = await User.findOne({ email });
        if (existing) {
          return res.status(400).json({ success: false, message: 'An account with this email already exists.' });
        }
        const otp = generateOtp();
        const user = await User.create({
          name,
          email,
          password,
          phone: phone || '',
          countryCode: countryCode || '+1',
          role: 'vendor',
          emailOtp: otp,
          emailOtpExpire: new Date(Date.now() + OTP_EXPIRE_MS),
        });
        try {
          await sendEmail(user.email, 'otp', [user.name, otp, 'vendor registration']);
        } catch (e) {
          console.error('Send OTP error:', e);
        }
        return res.status(201).json({
          success: true,
          message: 'Account created. OTP sent to your email.',
          data: { userId: user._id.toString(), email: user.email },
        });
      }

      // Step 2: Verify OTP -> return token
      if (step === 2) {
        const { email, otp } = req.body;
        if (!email || !otp) {
          return res.status(400).json({ success: false, message: 'Email and OTP are required.' });
        }
        const user = await User.findOne({ email }).select('+emailOtp +emailOtpExpire');
        if (!user || user.role !== 'vendor') {
          return res.status(400).json({ success: false, message: 'Invalid request.' });
        }
        if (!user.emailOtp || user.emailOtp !== otp || !user.emailOtpExpire || user.emailOtpExpire < new Date()) {
          return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });
        }
        user.emailOtp = undefined;
        user.emailOtpExpire = undefined;
        user.isVerified = true;
        await user.save();
        const token = jwt.sign(
          { id: user._id, email: user.email, role: user.role, vendorRegister: true },
          process.env.JWT_SECRET,
          { expiresIn: '1h' }
        );
        return res.json({
          success: true,
          message: 'Email verified.',
          data: {
            token,
            user: { id: user._id, name: user.name, email: user.email, role: user.role },
          },
        });
      }

      // Steps 3–5 require token from step 2
      const authHeader = req.headers.authorization;
      const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : req.body.token;
      if (!token) {
        return res.status(401).json({ success: false, message: 'Token required for this step.' });
      }
      let decoded;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
      } catch (e) {
        return res.status(401).json({ success: false, message: 'Invalid or expired token. Please complete step 2 again.' });
      }
      if (decoded.role !== 'vendor' || !decoded.vendorRegister) {
        return res.status(403).json({ success: false, message: 'Invalid token.' });
      }
      const userId = decoded.id;

      // Step 3: Business information
      if (step === 3) {
        const {
          businessName,
          businessType,
          businessEmail,
          businessDescription,
          businessRegistrationNumber,
          taxId,
          yearOfEstablishment,
          phone,
          countryCode,
          address,
          city,
          state,
          country,
          postalCode,
        } = req.body;
        if (!businessName || !businessEmail || !phone || !address || !city || !state || !country || !postalCode) {
          return res.status(400).json({ success: false, message: 'All business and address fields are required.' });
        }
        let vendor = await Vendor.findOne({ userId });
        const payload = {
          userId,
          businessName,
          businessType: businessType || undefined,
          businessEmail,
          businessDescription: businessDescription || undefined,
          businessRegistrationNumber: businessRegistrationNumber || undefined,
          taxId: taxId || undefined,
          yearOfEstablishment: yearOfEstablishment || undefined,
          phone,
          countryCode: countryCode || '+1',
          address,
          city,
          state,
          country,
          postalCode,
          status: 'pending',
        };
        if (vendor) {
          Object.assign(vendor, payload);
          await vendor.save();
        } else {
          vendor = await Vendor.create(payload);
        }
        return res.json({
          success: true,
          message: 'Business information saved.',
          data: { vendor },
        });
      }

      // Step 4: Business documents + bank details
      if (step === 4) {
        const vendor = await Vendor.findOne({ userId });
        if (!vendor) {
          return res.status(400).json({ success: false, message: 'Complete step 3 first.' });
        }
        const { businessDocuments, bankDetails } = req.body;
        if (businessDocuments && typeof businessDocuments === 'object') {
          vendor.businessDocuments = { ...vendor.businessDocuments, ...businessDocuments };
        }
        if (bankDetails && typeof bankDetails === 'object') {
          vendor.bankDetails = { ...vendor.bankDetails, ...bankDetails };
        }
        await vendor.save();
        return res.json({
          success: true,
          message: 'Documents and bank details saved.',
          data: { vendor },
        });
      }

      // Step 5: Store details + terms
      if (step === 5) {
        const vendor = await Vendor.findOne({ userId });
        if (!vendor) {
          return res.status(400).json({ success: false, message: 'Complete step 3 first.' });
        }
        const {
          logo,
          banner,
          category,
          specialization,
          shippingPolicy,
          returnRefundPolicy,
          termsAccepted,
        } = req.body;
        if (termsAccepted && typeof termsAccepted === 'object') {
          const now = new Date();
          vendor.termsAccepted = {
            platformAgreement: !!termsAccepted.platformAgreement,
            platformAgreementAt: termsAccepted.platformAgreement ? now : null,
            privacyPolicy: !!termsAccepted.privacyPolicy,
            privacyPolicyAt: termsAccepted.privacyPolicy ? now : null,
            commissionAgreement: !!termsAccepted.commissionAgreement,
            commissionAgreementAt: termsAccepted.commissionAgreement ? now : null,
          };
        }
        if (logo !== undefined) vendor.logo = logo;
        if (banner !== undefined) vendor.banner = banner;
        if (category !== undefined) vendor.category = Array.isArray(category) ? category : [];
        if (specialization !== undefined) vendor.specialization = specialization;
        if (shippingPolicy !== undefined) vendor.shippingPolicy = shippingPolicy;
        if (returnRefundPolicy !== undefined) vendor.returnRefundPolicy = returnRefundPolicy;
        await vendor.save();
        const user = await User.findById(userId);
        const fullToken = user.generateAuthToken();
        return res.json({
          success: true,
          message: 'Vendor registration complete. Pending admin approval.',
          data: {
            token: fullToken,
            user: { id: user._id, name: user.name, email: user.email, role: user.role },
            vendor,
          },
        });
      }

      return res.status(400).json({ success: false, message: 'Invalid step.' });
    } catch (err) {
      console.error('Vendor register error:', err);
      res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
  }
);

module.exports = router;
