// Redis client (optional - only if Redis is configured and package is installed)
let redisClient = null;

function initRedis() {
  if (!process.env.REDIS_URL) return;
  try {
    const redis = require('redis');
    redisClient = redis.createClient({
      url: process.env.REDIS_URL,
    });

    redisClient.on('error', (err) => {
      console.error('Redis Client Error:', err);
    });

    redisClient.on('connect', () => {
      console.log('Redis Client Connected');
    });

    redisClient.connect().catch((err) => {
      console.error('Redis connection failed:', err);
      redisClient = null;
    });
  } catch (err) {
    // redis package not installed or other load error – run without cache
    if (process.env.NODE_ENV !== 'test') {
      console.warn('Redis not available (install "redis" for caching). Running without cache.');
    }
  }
}

initRedis();

/**
 * Cache middleware for Express routes
 * @param {number} duration - Cache duration in seconds (default: 300 = 5 minutes)
 * @returns {Function} Express middleware
 */
const cache = (duration = 300) => {
  return async (req, res, next) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }

    // Skip cache if Redis is not available
    if (!redisClient) {
      return next();
    }

    // Skip cache if user is authenticated (personalized content)
    if (req.user) {
      return next();
    }

    try {
      const key = `cache:${req.originalUrl || req.url}`;
      
      // Try to get from cache
      const cached = await redisClient.get(key);
      
      if (cached) {
        const data = JSON.parse(cached);
        return res.json(data);
      }

      // Store original json method
      const originalJson = res.json.bind(res);

      // Override json method to cache response
      res.json = function (data) {
        // Cache the response
        redisClient
          .setEx(key, duration, JSON.stringify(data))
          .catch((err) => console.error('Redis set error:', err));

        // Call original json method
        return originalJson(data);
      };

      next();
    } catch (error) {
      console.error('Cache middleware error:', error);
      // Continue without caching if there's an error
      next();
    }
  };
};

/**
 * Clear cache for a specific key pattern
 * @param {string} pattern - Key pattern to match
 */
const clearCache = async (pattern) => {
  if (!redisClient) return;

  try {
    const keys = await redisClient.keys(`cache:${pattern}*`);
    if (keys.length > 0) {
      await redisClient.del(keys);
    }
  } catch (error) {
    console.error('Clear cache error:', error);
  }
};

/**
 * Clear all cache
 */
const clearAllCache = async () => {
  if (!redisClient) return;

  try {
    await redisClient.flushDb();
  } catch (error) {
    console.error('Clear all cache error:', error);
  }
};

module.exports = {
  cache,
  clearCache,
  clearAllCache,
  redisClient,
};

