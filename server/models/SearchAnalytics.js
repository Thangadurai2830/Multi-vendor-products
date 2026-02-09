const mongoose = require('mongoose');

const searchAnalyticsSchema = new mongoose.Schema(
  {
    query: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    resultsCount: {
      type: Number,
      default: 0,
    },
    filters: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    searchType: {
      type: String,
      enum: ['all', 'products', 'categories', 'vendors'],
      default: 'all',
    },
    clickedResult: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'resultType',
    },
    resultType: {
      type: String,
      enum: ['Product', 'Category', 'Vendor'],
    },
    sessionId: {
      type: String,
      index: true,
    },
    userAgent: String,
    ipAddress: String,
  },
  {
    timestamps: true,
  }
);

// Indexes for better query performance
searchAnalyticsSchema.index({ query: 'text' });
searchAnalyticsSchema.index({ createdAt: -1 });
searchAnalyticsSchema.index({ query: 1, createdAt: -1 });

// Virtual for popular searches
searchAnalyticsSchema.statics.getPopularSearches = async function (limit = 10) {
  return this.aggregate([
    {
      $group: {
        _id: '$query',
        count: { $sum: 1 },
        lastSearched: { $max: '$createdAt' },
      },
    },
    { $sort: { count: -1, lastSearched: -1 } },
    { $limit: limit },
    { $project: { query: '$_id', count: 1, _id: 0 } },
  ]);
};

const SearchAnalytics = mongoose.model('SearchAnalytics', searchAnalyticsSchema);

module.exports = SearchAnalytics;

