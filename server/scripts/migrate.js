#!/usr/bin/env node

/**
 * Database Migration Script
 * Handles database schema updates and migrations
 */

const mongoose = require('mongoose');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('❌ Error: MONGODB_URI not found in environment variables');
  process.exit(1);
}

// Migration functions
const migrations = [
  {
    version: '1.0.0',
    description: 'Initial schema setup',
    up: async () => {
      console.log('✅ Initial schema already exists');
    },
    down: async () => {
      console.log('⚠️  Rollback not implemented for initial schema');
    },
  },
  {
    version: '1.1.0',
    description: 'Add indexes for performance',
    up: async () => {
      const { Product, Order, User, Vendor } = require('../models');
      
      // Create indexes
      await Product.collection.createIndex({ name: 'text', description: 'text' });
      await Product.collection.createIndex({ vendorId: 1, status: 1 });
      await Order.collection.createIndex({ customerId: 1, createdAt: -1 });
      await Order.collection.createIndex({ vendorId: 1, status: 1 });
      await User.collection.createIndex({ email: 1 }, { unique: true });
      await Vendor.collection.createIndex({ userId: 1 }, { unique: true });
      
      console.log('✅ Indexes created');
    },
    down: async () => {
      console.log('⚠️  Index rollback not implemented');
    },
  },
];

async function runMigrations() {
  try {
    console.log('🔌 Connecting to database...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to database');

    // Check migration status
    const db = mongoose.connection.db;
    let migrationCollection;
    
    try {
      migrationCollection = db.collection('migrations');
    } catch (error) {
      migrationCollection = await db.createCollection('migrations');
    }

    // Get completed migrations
    const completedMigrations = await migrationCollection.find({}).toArray();
    const completedVersions = completedMigrations.map(m => m.version);

    // Run pending migrations
    for (const migration of migrations) {
      if (completedVersions.includes(migration.version)) {
        console.log(`⏭️  Skipping migration ${migration.version}: ${migration.description}`);
        continue;
      }

      console.log(`🔄 Running migration ${migration.version}: ${migration.description}`);
      
      try {
        await migration.up();
        
        // Record migration
        await migrationCollection.insertOne({
          version: migration.version,
          description: migration.description,
          appliedAt: new Date(),
        });
        
        console.log(`✅ Migration ${migration.version} completed`);
      } catch (error) {
        console.error(`❌ Migration ${migration.version} failed:`, error);
        throw error;
      }
    }

    console.log('✅ All migrations completed');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration error:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

// Run migrations
if (require.main === module) {
  runMigrations();
}

module.exports = { runMigrations };
