const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a name'],
      trim: true,
      maxlength: [100, 'Name cannot be more than 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Please provide an email'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email',
      ],
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: ['admin', 'vendor', 'customer'],
      default: 'customer',
      required: true,
    },
    profileImage: {
      type: String,
      default: null,
    },
    // Phone (for vendor registration & MFA)
    phone: {
      type: String,
      trim: true,
      default: null,
    },
    countryCode: {
      type: String,
      trim: true,
      default: '+1',
    },
    phoneVerified: {
      type: Boolean,
      default: false,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    verificationToken: {
      type: String,
      default: null,
    },
    // Email OTP (verify via OTP)
    emailOtp: {
      type: String,
      default: null,
      select: false,
    },
    emailOtpExpire: {
      type: Date,
      default: null,
      select: false,
    },
    phoneOtp: {
      type: String,
      default: null,
      select: false,
    },
    phoneOtpExpire: {
      type: Date,
      default: null,
      select: false,
    },
    resetPasswordToken: {
      type: String,
      default: null,
    },
    resetPasswordExpire: {
      type: Date,
      default: null,
    },
    // MFA
    mfaEnabled: {
      type: Boolean,
      default: false,
    },
    mfaSecret: {
      type: String,
      default: null,
      select: false,
    },
    mfaBackupCodes: [
      {
        type: String,
        select: false,
      },
    ],
    mfaMethod: {
      type: String,
      enum: ['email', 'sms', 'authenticator'],
      default: null,
    },
    // Remember Me
    rememberMeToken: {
      type: String,
      default: null,
      select: false,
    },
    rememberMeExpire: {
      type: Date,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password method
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Generate JWT token method
userSchema.methods.generateAuthToken = function (expiresIn) {
  return jwt.sign(
    {
      id: this._id,
      email: this.email,
      role: this.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: expiresIn || process.env.JWT_EXPIRE || '30d',
    }
  );
};

// Generate remember-me token (longer expiry)
userSchema.methods.generateRememberMeToken = function () {
  return jwt.sign(
    {
      id: this._id,
      email: this.email,
      role: this.role,
      rememberMe: true,
    },
    process.env.JWT_SECRET,
    { expiresIn: '90d' }
  );
};

module.exports = mongoose.model('User', userSchema);

