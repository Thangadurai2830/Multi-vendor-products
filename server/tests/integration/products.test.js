const request = require('supertest');
const mongoose = require('mongoose');
const { app } = require('../../server');
const { User, Vendor, Product, Category } = require('../../models');

describe('Products API Integration Tests', () => {
  let vendorToken;
  let customerToken;
  let vendorId;
  let categoryId;

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI);
    }
  });

  afterAll(async () => {
    await User.deleteMany({ email: /test.*@example\.com/ });
    await Vendor.deleteMany({ businessName: /Test.*Vendor/ });
    await Product.deleteMany({ name: /Test.*Product/ });
    await Category.deleteMany({ name: /Test.*Category/ });
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Create test vendor
    const vendorUser = await User.create({
      name: 'Test Vendor',
      email: 'vendor@example.com',
      password: 'Test123!@#',
      role: 'vendor',
    });

    const vendor = await Vendor.create({
      userId: vendorUser._id,
      businessName: 'Test Vendor Business',
      businessEmail: 'vendor@example.com',
      status: 'approved',
    });

    vendorId = vendor._id;

    const vendorLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'vendor@example.com',
        password: 'Test123!@#',
      });

    vendorToken = vendorLogin.body.data.token;

    // Create test customer
    const customerUser = await User.create({
      name: 'Test Customer',
      email: 'customer@example.com',
      password: 'Test123!@#',
      role: 'customer',
    });

    const customerLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'customer@example.com',
        password: 'Test123!@#',
      });

    customerToken = customerLogin.body.data.token;

    // Create test category
    const category = await Category.create({
      name: 'Test Category',
      slug: 'test-category',
      description: 'Test category description',
    });

    categoryId = category._id;
  });

  describe('POST /api/products', () => {
    it('should create a product as vendor', async () => {
      const productData = {
        name: 'Test Product',
        description: 'Test product description',
        price: 99.99,
        quantity: 100,
        category: categoryId,
        vendorId: vendorId,
        images: ['https://example.com/image.jpg'],
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send(productData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.product.name).toBe(productData.name);
      expect(response.body.data.product.price).toBe(productData.price);
    });

    it('should not create product without authentication', async () => {
      const response = await request(app)
        .post('/api/products')
        .send({
          name: 'Test Product',
          price: 99.99,
        })
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/products', () => {
    beforeEach(async () => {
      // Create test products
      await Product.create({
        name: 'Test Product 1',
        description: 'Description 1',
        price: 99.99,
        quantity: 100,
        category: categoryId,
        vendorId: vendorId,
        status: 'active',
      });

      await Product.create({
        name: 'Test Product 2',
        description: 'Description 2',
        price: 149.99,
        quantity: 50,
        category: categoryId,
        vendorId: vendorId,
        status: 'active',
      });
    });

    it('should get all products', async () => {
      const response = await request(app)
        .get('/api/products')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.products).toBeInstanceOf(Array);
      expect(response.body.data.products.length).toBeGreaterThan(0);
    });

    it('should filter products by category', async () => {
      const response = await request(app)
        .get(`/api/products?category=${categoryId}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.products.every(p => 
        p.category._id === categoryId.toString() || p.category === categoryId.toString()
      )).toBe(true);
    });

    it('should search products by name', async () => {
      const response = await request(app)
        .get('/api/products?search=Test Product')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.products.length).toBeGreaterThan(0);
    });
  });

  describe('GET /api/products/:id', () => {
    let productId;

    beforeEach(async () => {
      const product = await Product.create({
        name: 'Test Product Detail',
        description: 'Test description',
        price: 199.99,
        quantity: 75,
        category: categoryId,
        vendorId: vendorId,
        status: 'active',
      });
      productId = product._id;
    });

    it('should get product by id', async () => {
      const response = await request(app)
        .get(`/api/products/${productId}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.product._id).toBe(productId.toString());
      expect(response.body.data.product.name).toBe('Test Product Detail');
    });

    it('should return 404 for non-existent product', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .get(`/api/products/${fakeId}`)
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });
});
