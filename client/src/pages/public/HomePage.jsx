import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { staggerContainer, staggerItem } from '../../utils/animations';
import {
  HiShoppingBag,
  HiUsers,
  HiCube,
  HiStar,
  HiArrowRight,
  HiChevronLeft,
  HiChevronRight,
} from 'react-icons/hi';
import MainLayout from '../../components/layout/MainLayout';
import Button from '../../components/common/Button';
import ProductCard from '../../components/common/ProductCard';
import VendorCard from '../../components/common/VendorCard';
import CategoryCard from '../../components/common/CategoryCard';
import Loader from '../../components/common/Loader';
import SEO from '../../components/seo/SEO';
import { fetchProducts } from '../../store/slices/productSlice';
import { fetchVendors } from '../../store/slices/vendorSlice';
import { generateWebsiteStructuredData } from '../../utils/structuredData';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const HomePage = () => {
  const dispatch = useDispatch();
  const { products, isLoading: productsLoading } = useSelector(
    (state) => state.products
  );
  const { vendors, isLoading: vendorsLoading } = useSelector(
    (state) => state.vendors
  );

  const [categories, setCategories] = useState([]);
  const [testimonials] = useState([
    {
      id: 1,
      name: 'John Doe',
      role: 'Business Owner',
      image: 'https://ui-avatars.com/api/?name=John+Doe',
      text: 'This platform has transformed how we source products. Amazing quality and great vendors!',
      rating: 5,
    },
    {
      id: 2,
      name: 'Jane Smith',
      role: 'Retail Manager',
      image: 'https://ui-avatars.com/api/?name=Jane+Smith',
      text: 'The multi-vendor approach gives us access to a wide range of products. Highly recommended!',
      rating: 5,
    },
    {
      id: 3,
      name: 'Mike Johnson',
      role: 'Entrepreneur',
      image: 'https://ui-avatars.com/api/?name=Mike+Johnson',
      text: 'Best platform for B2B product sourcing. Easy to use and reliable vendors.',
      rating: 5,
    },
  ]);

  const [currentTestimonial, setCurrentTestimonial] = useState(0);
  const [stats, setStats] = useState({
    products: 0,
    vendors: 0,
    orders: 0,
    customers: 0,
  });

  useEffect(() => {
    // Fetch featured products
    dispatch(
      fetchProducts({ isFeatured: true, limit: 8, sortBy: 'date', sortOrder: 'desc' })
    );

    // Fetch top vendors
    dispatch(fetchVendors({ status: 'approved', limit: 6 }));

    // Fetch categories
    const fetchCategories = async () => {
      try {
        const response = await axios.get(`${API_URL}/categories?flat=true&includeInactive=false`);
        setCategories(response.data.data.categories.slice(0, 6));
      } catch (error) {
        console.error('Failed to fetch categories:', error);
      }
    };
    fetchCategories();

    // Animate statistics
    const animateStats = () => {
      const targetStats = {
        products: 10000,
        vendors: 500,
        orders: 50000,
        customers: 25000,
      };

      const duration = 2000;
      const steps = 60;
      const stepDuration = duration / steps;

      let currentStep = 0;
      const interval = setInterval(() => {
        currentStep++;
        const progress = currentStep / steps;
        const easeOutQuart = 1 - Math.pow(1 - progress, 4);

        setStats({
          products: Math.floor(targetStats.products * easeOutQuart),
          vendors: Math.floor(targetStats.vendors * easeOutQuart),
          orders: Math.floor(targetStats.orders * easeOutQuart),
          customers: Math.floor(targetStats.customers * easeOutQuart),
        });

        if (currentStep >= steps) {
          clearInterval(interval);
        }
      }, stepDuration);
    };

    animateStats();
  }, [dispatch]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTestimonial((prev) => (prev + 1) % testimonials.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [testimonials.length]);

  const featuredProducts = products.slice(0, 8);
  const topVendors = vendors.slice(0, 6);

  const siteUrl = window.location.origin;
  const structuredData = generateWebsiteStructuredData(
    'Multi-Vendor Product Catalog',
    siteUrl,
    'Discover thousands of products from verified vendors. Quality guaranteed, prices you\'ll love.'
  );

  return (
    <MainLayout>
      <SEO
        title="Multi-Vendor Product Catalog - Your Marketplace"
        description="Discover thousands of products from verified vendors. Quality guaranteed, prices you'll love. Shop now from our wide range of categories."
        keywords="multi-vendor, marketplace, products, vendors, B2B, B2C, ecommerce, shopping"
        url={siteUrl}
        structuredData={structuredData}
      />
      {/* Hero Section */}
      <section className="relative min-h-[600px] flex items-center justify-center overflow-hidden bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600">
        <div className="absolute inset-0 bg-black/20" />
        <div className="absolute inset-0">
          <div className="absolute top-20 left-10 w-72 h-72 bg-blue-400 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob" />
          <div className="absolute top-40 right-10 w-72 h-72 bg-purple-400 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob animation-delay-2000" />
          <div className="absolute -bottom-8 left-1/2 w-72 h-72 bg-pink-400 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob animation-delay-4000" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-5xl md:text-7xl font-extrabold text-white mb-6">
              Your Multi-Vendor
              <br />
              <span className="bg-gradient-to-r from-yellow-300 to-pink-300 bg-clip-text text-transparent">
                Marketplace
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-white/90 mb-8 max-w-3xl mx-auto">
              Discover thousands of products from verified vendors. Quality
              guaranteed, prices you'll love.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/products">
                <Button variant="primary" size="lg" icon={<HiShoppingBag />}>
                  Shop Now
                </Button>
              </Link>
              <Link to="/vendors">
                <Button variant="outline" size="lg" className="bg-white/10 border-white/30 text-white hover:bg-white/20">
                  Become a Vendor
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="py-16 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { icon: HiCube, label: 'Products', value: stats.products, suffix: '+' },
              { icon: HiUsers, label: 'Vendors', value: stats.vendors, suffix: '+' },
              { icon: HiShoppingBag, label: 'Orders', value: stats.orders, suffix: '+' },
              { icon: HiStar, label: 'Customers', value: stats.customers, suffix: '+' },
            ].map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="text-center"
              >
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white mb-4">
                  <stat.icon size={32} />
                </div>
                <div className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
                  {stat.value.toLocaleString()}
                  {stat.suffix}
                </div>
                <div className="text-gray-600 dark:text-gray-400">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="py-16 bg-gray-50 dark:bg-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Shop by Category
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Browse our wide range of product categories
              </p>
            </div>
            <Link to="/products">
              <Button variant="ghost" icon={<HiArrowRight />} iconPosition="right">
                View All
              </Button>
            </Link>
          </div>
          {categories.length > 0 ? (
            <motion.div
              variants={staggerContainer}
              initial="initial"
              animate="animate"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {categories.map((category, index) => (
                <motion.div key={category._id} variants={staggerItem}>
                  <CategoryCard category={category} index={index} />
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-600 dark:text-gray-400">No categories available</p>
            </div>
          )}
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-16 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Featured Products
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Handpicked products just for you
              </p>
            </div>
            <Link to="/products">
              <Button variant="ghost" icon={<HiArrowRight />} iconPosition="right">
                View All
              </Button>
            </Link>
          </div>
          {productsLoading ? (
            <Loader />
          ) : featuredProducts.length > 0 ? (
            <motion.div
              variants={staggerContainer}
              initial="initial"
              animate="animate"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
            >
              {featuredProducts.map((product, index) => (
                <motion.div key={product._id} variants={staggerItem}>
                  <ProductCard product={product} index={index} />
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-600 dark:text-gray-400">No featured products available</p>
            </div>
          )}
        </div>
      </section>

      {/* Top Vendors */}
      <section className="py-16 bg-gray-50 dark:bg-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Top Vendors
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Shop from our verified and trusted vendors
              </p>
            </div>
            <Link to="/vendors">
              <Button variant="ghost" icon={<HiArrowRight />} iconPosition="right">
                View All
              </Button>
            </Link>
          </div>
          {vendorsLoading ? (
            <Loader />
          ) : topVendors.length > 0 ? (
            <motion.div
              variants={staggerContainer}
              initial="initial"
              animate="animate"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {topVendors.map((vendor, index) => (
                <motion.div key={vendor._id} variants={staggerItem}>
                  <VendorCard vendor={vendor} index={index} />
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-600 dark:text-gray-400">No vendors available</p>
            </div>
          )}
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-16 bg-white dark:bg-gray-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              What Our Customers Say
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              Real feedback from real customers
            </p>
          </div>
          <div className="relative">
            <motion.div
              key={currentTestimonial}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-800 dark:to-gray-700 rounded-2xl p-8 shadow-lg"
            >
              <div className="flex items-center space-x-4 mb-4">
                <img
                  src={testimonials[currentTestimonial].image}
                  alt={testimonials[currentTestimonial].name}
                  className="w-16 h-16 rounded-full"
                />
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white">
                    {testimonials[currentTestimonial].name}
                  </h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {testimonials[currentTestimonial].role}
                  </p>
                </div>
              </div>
              <div className="flex items-center mb-4">
                {[...Array(testimonials[currentTestimonial].rating)].map((_, i) => (
                  <HiStar key={i} className="text-yellow-400 fill-current" size={20} />
                ))}
              </div>
              <p className="text-gray-700 dark:text-gray-300 text-lg italic">
                "{testimonials[currentTestimonial].text}"
              </p>
            </motion.div>
            <div className="flex justify-center space-x-2 mt-6">
              {testimonials.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentTestimonial(index)}
                  className={`w-2 h-2 rounded-full transition-all ${
                    index === currentTestimonial
                      ? 'bg-blue-600 w-8'
                      : 'bg-gray-300 dark:bg-gray-600'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>
    </MainLayout>
  );
};

export default HomePage;

