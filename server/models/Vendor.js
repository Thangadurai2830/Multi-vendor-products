const mongoose = require('mongoose');

const vendorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      unique: true,
    },
    businessName: {
      type: String,
      required: [true, 'Business name is required'],
      trim: true,
      maxlength: [200, 'Business name cannot be more than 200 characters'],
    },
    businessType: {
      type: String,
      enum: ['sole_proprietorship', 'llc', 'corporation', 'partnership', 'other'],
      default: null,
    },
    businessDescription: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot be more than 2000 characters'],
    },
    businessEmail: {
      type: String,
      required: [true, 'Business email is required'],
      lowercase: true,
      trim: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email',
      ],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    countryCode: {
      type: String,
      trim: true,
      default: '+1',
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
    },
    country: {
      type: String,
      required: [true, 'Country is required'],
      trim: true,
    },
    postalCode: {
      type: String,
      required: [true, 'Postal code is required'],
      trim: true,
    },
    taxId: {
      type: String,
      trim: true,
    },
    businessRegistrationNumber: {
      type: String,
      trim: true,
    },
    yearOfEstablishment: {
      type: Number,
      min: 1900,
      max: new Date().getFullYear(),
      default: null,
    },
    // Business documents (URLs from upload)
    businessDocuments: {
      registrationCertificate: { type: String, default: null },
      taxDocument: { type: String, default: null },
      idProof: { type: String, default: null },
    },
    // Bank details for payouts (store last4 + reference only; full details via secure flow in production)
    bankDetails: {
      accountName: { type: String, trim: true, default: null },
      bankName: { type: String, trim: true, default: null },
      accountNumberLast4: { type: String, trim: true, maxlength: 4, default: null },
      routingCode: { type: String, trim: true, default: null },
      currency: { type: String, trim: true, default: 'USD' },
      documentUrl: { type: String, default: null },
    },
    // Store details
    logo: {
      type: String,
      default: null,
    },
    banner: {
      type: String,
      default: null,
    },
    category: {
      type: [String],
      default: [],
      trim: true,
    },
    specialization: {
      type: String,
      trim: true,
      maxlength: [500],
      default: null,
    },
    shippingPolicy: {
      type: String,
      trim: true,
      maxlength: [5000],
      default: null,
    },
    returnRefundPolicy: {
      type: String,
      trim: true,
      maxlength: [5000],
      default: null,
    },
    // Terms accepted (vendor registration)
    termsAccepted: {
      platformAgreement: { type: Boolean, default: false },
      platformAgreementAt: { type: Date, default: null },
      privacyPolicy: { type: Boolean, default: false },
      privacyPolicyAt: { type: Date, default: null },
      commissionAgreement: { type: Boolean, default: false },
      commissionAgreementAt: { type: Date, default: null },
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalSales: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'suspended'],
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster queries (userId already indexed via unique: true)
vendorSchema.index({ status: 1 });
vendorSchema.index({ rating: -1 });

module.exports = mongoose.model('Vendor', vendorSchema);

