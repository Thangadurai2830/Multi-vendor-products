#!/usr/bin/env node

/**
 * Build script for production deployment
 * This script prepares the application for production
 */

const fs = require('fs');
const path = require('path');

console.log('🚀 Starting production build...');

// Check if .env file exists
const envPath = path.join(__dirname, '..', '.env');
if (!fs.existsSync(envPath)) {
  console.error('❌ Error: .env file not found!');
  console.log('📝 Please create a .env file based on env.example');
  process.exit(1);
}

// Verify required environment variables
require('dotenv').config();
const requiredVars = [
  'MONGODB_URI',
  'JWT_SECRET',
  'PORT',
];

const missingVars = requiredVars.filter(varName => !process.env[varName]);

if (missingVars.length > 0) {
  console.error('❌ Error: Missing required environment variables:');
  missingVars.forEach(varName => console.error(`   - ${varName}`));
  process.exit(1);
}

console.log('✅ Environment variables validated');
console.log('✅ Build completed successfully!');
console.log('📦 Ready for deployment');
