const express = require('express');
const router = express.Router();
const { Product, Category, Vendor } = require('../models');

/**
 * Generate sitemap.xml
 * 
 * This endpoint generates a sitemap for search engines
 * In production, you might want to generate this statically and serve it
 */
router.get('/sitemap.xml', async (req, res) => {
  try {
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const currentDate = new Date().toISOString().split('T')[0];

    // Get all active products
    const products = await Product.find({ isActive: true })
      .select('_id updatedAt')
      .lean();

    // Get all active categories
    const categories = await Category.find({ isActive: true })
      .select('_id updatedAt')
      .lean();

    // Get all approved vendors
    const vendors = await Vendor.find({ status: 'approved' })
      .select('_id updatedAt')
      .lean();

    // Build sitemap XML
    let sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">`;

    // Homepage
    sitemap += `
  <url>
    <loc>${baseUrl}</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>`;

    // Products page
    sitemap += `
  <url>
    <loc>${baseUrl}/products</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>`;

    // Individual products
    products.forEach((product) => {
      const lastmod = product.updatedAt
        ? new Date(product.updatedAt).toISOString().split('T')[0]
        : currentDate;
      sitemap += `
  <url>
    <loc>${baseUrl}/products/${product._id}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
    });

    // Vendors page
    sitemap += `
  <url>
    <loc>${baseUrl}/vendors</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`;

    // Individual vendors
    vendors.forEach((vendor) => {
      const lastmod = vendor.updatedAt
        ? new Date(vendor.updatedAt).toISOString().split('T')[0]
        : currentDate;
      sitemap += `
  <url>
    <loc>${baseUrl}/vendors/${vendor._id}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`;
    });

    // Categories
    categories.forEach((category) => {
      const lastmod = category.updatedAt
        ? new Date(category.updatedAt).toISOString().split('T')[0]
        : currentDate;
      sitemap += `
  <url>
    <loc>${baseUrl}/products?category=${category._id}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.6</priority>
  </url>`;
    });

    // Search page
    sitemap += `
  <url>
    <loc>${baseUrl}/search</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.5</priority>
  </url>`;

    sitemap += `
</urlset>`;

    res.set('Content-Type', 'text/xml');
    res.send(sitemap);
  } catch (error) {
    console.error('Sitemap generation error:', error);
    res.status(500).send('Error generating sitemap');
  }
});

/**
 * Generate robots.txt
 */
router.get('/robots.txt', (req, res) => {
  const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  
  const robotsTxt = `User-agent: *
Allow: /
Disallow: /api/
Disallow: /vendor/
Disallow: /admin/
Disallow: /checkout
Disallow: /cart

# Sitemap
Sitemap: ${baseUrl}/api/sitemap.xml

# Crawl-delay (optional)
Crawl-delay: 1
`;

  res.set('Content-Type', 'text/plain');
  res.send(robotsTxt);
});

module.exports = router;

