#!/usr/bin/env node

/**
 * Seed default vendor user and profile for vendor dashboard access.
 * Run: node scripts/seedVendor.js (from server folder)
 * Credentials: vendor@gmail.com / Vendor@123
 */

const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const MONGODB_URI = process.env.MONGODB_URI;
const User = require('../models/User');
const Vendor = require('../models/Vendor');

const VENDOR_EMAIL = 'vendor@gmail.com';
const VENDOR_PASSWORD = 'Vendor@123';
const VENDOR_NAME = 'Vendor User';

const VENDOR_PROFILE = {
  businessName: 'Demo Vendor Store',
  businessDescription: 'A sample vendor for testing the multi-vendor dashboard.',
  businessEmail: 'vendor@gmail.com',
  phone: '+1234567890',
  address: '123 Business Street',
  city: 'New York',
  state: 'NY',
  country: 'USA',
  postalCode: '10001',
  taxId: '',
  businessRegistrationNumber: '',
  status: 'approved',
};

async function seedVendor() {
  if (!MONGODB_URI) {
    console.error('❌ MONGODB_URI missing. Set it in server/.env');
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    let user = await User.findOne({ email: VENDOR_EMAIL });

    if (!user) {
      user = await User.create({
        name: VENDOR_NAME,
        email: VENDOR_EMAIL,
        password: VENDOR_PASSWORD,
        role: 'vendor',
        isVerified: true,
      });
      console.log('✅ Vendor user created:', VENDOR_EMAIL);
    } else {
      if (user.role !== 'vendor') {
        user.role = 'vendor';
        await user.save();
        console.log('✅ User role updated to vendor:', VENDOR_EMAIL);
      } else {
        console.log('✅ Vendor user already exists:', VENDOR_EMAIL);
      }
    }

    let existingVendor = await Vendor.findOne({ userId: user._id });
    if (!existingVendor) {
      await Vendor.create({
        userId: user._id,
        businessName: VENDOR_PROFILE.businessName,
        businessDescription: VENDOR_PROFILE.businessDescription,
        businessEmail: VENDOR_PROFILE.businessEmail,
        phone: VENDOR_PROFILE.phone,
        address: VENDOR_PROFILE.address,
        city: VENDOR_PROFILE.city,
        state: VENDOR_PROFILE.state,
        country: VENDOR_PROFILE.country,
        postalCode: VENDOR_PROFILE.postalCode,
        taxId: VENDOR_PROFILE.taxId,
        businessRegistrationNumber: VENDOR_PROFILE.businessRegistrationNumber,
        status: VENDOR_PROFILE.status,
      });
      console.log('✅ Vendor profile created and approved');
    } else {
      if (existingVendor.status !== 'approved') {
        existingVendor.status = 'approved';
        await existingVendor.save();
        console.log('✅ Vendor profile approved');
      } else {
        console.log('✅ Vendor profile already exists and is approved');
      }
    }

    console.log('');
    console.log('   Login: vendor@gmail.com');
    console.log('   Password: Vendor@123');
    console.log('   Use these to access the vendor dashboard.');
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    await mongoose.connection.close();
    process.exit(1);
  }
}

seedVendor();
