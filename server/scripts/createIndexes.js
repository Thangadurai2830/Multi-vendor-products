#!/usr/bin/env node

/**
 * Script to create MongoDB indexes for optimal search performance
 * Run this after deploying or when indexes need to be recreated
 */

const mongoose = require('mongoose');
require('dotenv').config();

const { Product, Category, Vendor, Order, Review } = require('../models');

async function createIndexes() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    console.log('\n📊 Creating indexes...\n');

    // Product indexes
    console.log('Creating Product indexes...');
    const productIndexes = await Product.collection.getIndexes();
    console.log('Existing Product indexes:', Object.keys(productIndexes));

    // Create indexes (Mongoose will skip if they already exist)
    await Product.collection.createIndex(
      { name: 'text', description: 'text' },
      {
        weights: { name: 10, description: 5 },
        name: 'product_text_search',
      }
    );
    console.log('✅ Text search index created');

    await Product.collection.createIndex(
      { category: 1, isActive: 1, price: 1 },
      { name: 'category_active_price' }
    );
    console.log('✅ Category + active + price index created');

    await Product.collection.createIndex(
      { vendorId: 1, isActive: 1, createdAt: -1 },
      { name: 'vendor_active_date' }
    );
    console.log('✅ Vendor + active + date index created');

    await Product.collection.createIndex(
      { isFeatured: 1, isActive: 1, createdAt: -1 },
      { name: 'featured_active_date' }
    );
    console.log('✅ Featured + active + date index created');

    await Product.collection.createIndex(
      { price: 1, createdAt: -1 },
      {
        partialFilterExpression: { isActive: true },
        name: 'active_products_price_date',
      }
    );
    console.log('✅ Partial index for active products created');

    await Product.collection.createIndex(
      { vendorId: 1, category: 1, isActive: 1 },
      { name: 'vendor_category_active' }
    );
    console.log('✅ Vendor + category + active index created');

    await Product.collection.createIndex(
      { tags: 1, isActive: 1 },
      { name: 'tags_active' }
    );
    console.log('✅ Tags + active index created');

    // Category indexes
    console.log('\nCreating Category indexes...');
    await Category.collection.createIndex({ name: 1, isActive: 1 });
    await Category.collection.createIndex({ slug: 1 }, { unique: true, sparse: true });
    console.log('✅ Category indexes created');

    // Vendor indexes
    console.log('\nCreating Vendor indexes...');
    await Vendor.collection.createIndex({ userId: 1 }, { unique: true });
    await Vendor.collection.createIndex({ status: 1, createdAt: -1 });
    console.log('✅ Vendor indexes created');

    // Order indexes
    console.log('\nCreating Order indexes...');
    await Order.collection.createIndex({ customerId: 1, createdAt: -1 });
    await Order.collection.createIndex({ vendorId: 1, status: 1, createdAt: -1 });
    await Order.collection.createIndex({ orderId: 1 }, { unique: true });
    console.log('✅ Order indexes created');

    // Review indexes
    console.log('\nCreating Review indexes...');
    await Review.collection.createIndex({ productId: 1, isApproved: 1, createdAt: -1 });
    await Review.collection.createIndex({ userId: 1, createdAt: -1 });
    console.log('✅ Review indexes created');

    console.log('\n✅ All indexes created successfully!');
    console.log('\n📈 Index Statistics:');
    
    const productStats = await Product.collection.stats();
    console.log(`Product collection: ${productStats.count} documents`);
    console.log(`Indexes: ${Object.keys(await Product.collection.getIndexes()).length}`);

    await mongoose.connection.close();
    console.log('\n✅ Database connection closed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating indexes:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  createIndexes();
}

module.exports = { createIndexes };
