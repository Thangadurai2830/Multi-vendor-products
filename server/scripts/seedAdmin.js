#!/usr/bin/env node

/**
 * Seed default admin user for admin dashboard access.
 * Run: node scripts/seedAdmin.js (from server folder)
 * Credentials: admin@gmail.com / Admin@123
 */

const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const MONGODB_URI = process.env.MONGODB_URI;
const User = require('../models/User');

const ADMIN_EMAIL = 'admin@gmail.com';
const ADMIN_PASSWORD = 'Admin@123';
const ADMIN_NAME = 'Admin';

async function seedAdmin() {
  if (!MONGODB_URI) {
    console.error('❌ MONGODB_URI missing. Set it in server/.env');
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const existing = await User.findOne({ email: ADMIN_EMAIL });
    if (existing) {
      if (existing.role === 'admin') {
        console.log('✅ Admin user already exists:', ADMIN_EMAIL);
      } else {
        existing.role = 'admin';
        await existing.save();
        console.log('✅ Updated user to admin:', ADMIN_EMAIL);
      }
    } else {
      await User.create({
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        role: 'admin',
        isVerified: true,
      });
      console.log('✅ Admin user created:', ADMIN_EMAIL);
    }

    console.log('   Login: admin@gmail.com');
    console.log('   Password: Admin@123');
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    await mongoose.connection.close();
    process.exit(1);
  }
}

seedAdmin();
