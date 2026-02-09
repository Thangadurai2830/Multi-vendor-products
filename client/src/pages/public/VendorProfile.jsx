import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  HiStar,
  HiLocationMarker,
  HiMail,
  HiPhone,
  HiCheckCircle,
  HiArrowLeft,
} from 'react-icons/hi';
import MainLayout from '../../components/layout/MainLayout';
import Breadcrumb from '../../components/layout/Breadcrumb';
import ProductCard from '../../components/common/ProductCard';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import SEO from '../../components/seo/SEO';
import { fetchVendorById } from '../../store/slices/vendorSlice';
import { fetchProducts } from '../../store/slices/productSlice';
import { generateVendorStructuredData } from '../../utils/structuredData';
import { trackVendorView } from '../../utils/analytics';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const VendorProfile = () => {
  const dispatch = useDispatch();
  const { id } = useParams();
  const { currentVendor, isLoading: vendorLoading } = useSelector(
    (state) => state.vendors
  );
  const { products, isLoading: productsLoading } = useSelector(
    (state) => state.products
  );

  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (id) {
      dispatch(fetchVendorById(id));
      dispatch(fetchProducts({ vendorId: id, limit: 12 }));
    }
  }, [dispatch, id]);

  useEffect(() => {
    if (currentVendor) {
      // Fetch vendor reviews
      const fetchReviews = async () => {
        try {
          const response = await axios.get(
            `${API_URL}/reviews/vendor/${currentVendor._id}`
          );
          setReviews(response.data.data.reviews || []);
        } catch (error) {
          console.error('Failed to fetch reviews:', error);
        }
      };

      // Fetch vendor stats
      const fetchStats = async () => {
        try {
          const response = await axios.get(
            `${API_URL}/vendors/dashboard/stats`,
            {
              headers: {
                Authorization: `Bearer ${localStorage.getItem('token')}`,
              },
            }
          );
          setStats(response.data.data.stats);
        } catch (error) {
          // Stats might not be available for public view
          console.error('Failed to fetch stats:', error);
        }
      };

      fetchReviews();
    }
  }, [currentVendor]);

  // Generate structured data
  const vendorStructuredData = currentVendor
    ? generateVendorStructuredData(currentVendor, currentVendor.userId)
    : null;

  if (vendorLoading || !currentVendor) {
    return (
      <MainLayout>
        <SEO
          title="Loading Vendor"
          description="Loading vendor profile..."
        />
        <Loader fullScreen message="Loading vendor profile..." />
      </MainLayout>
    );
  }

  const vendorUrl = `${window.location.origin}/vendors/${currentVendor._id}`;
  const vendorImage = currentVendor.banner || currentVendor.logo || '/placeholder-vendor.jpg';

  return (
    <MainLayout>
      <SEO
        title={currentVendor.businessName}
        description={currentVendor.businessDescription || `Shop products from ${currentVendor.businessName}`}
        image={vendorImage}
        url={vendorUrl}
        type="profile"
        structuredData={vendorStructuredData}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Breadcrumb
          items={[
            { label: 'Vendors', path: '/vendors' },
            { label: currentVendor.businessName, path: `/vendors/${currentVendor._id}` },
          ]}
        />

        {/* Vendor Header */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden mb-8">
          <div className="relative h-64 bg-gradient-to-br from-blue-500 to-purple-600">
            {currentVendor.banner && (
              <img
                src={currentVendor.banner}
                alt={currentVendor.businessName}
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-black/20" />
          </div>

          <div className="p-6">
            <div className="flex flex-col md:flex-row items-start md:items-center space-y-4 md:space-y-0 md:space-x-6">
              <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white dark:border-gray-800 shadow-lg bg-white dark:bg-gray-800 flex items-center justify-center -mt-12">
                {currentVendor.logo ? (
                  <img
                    src={currentVendor.logo}
                    alt={currentVendor.businessName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-blue-600 dark:text-blue-400 text-3xl font-bold">
                    {currentVendor.businessName?.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>

              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-2">
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                    {currentVendor.businessName}
                  </h1>
                  {currentVendor.status === 'approved' && (
                    <span className="bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400 text-xs font-bold px-2 py-1 rounded-full flex items-center space-x-1">
                      <HiCheckCircle size={12} />
                      <span>Verified</span>
                    </span>
                  )}
                </div>

                {currentVendor.rating > 0 && (
                  <div className="flex items-center space-x-2 mb-2">
                    <div className="flex items-center">
                      {[...Array(5)].map((_, i) => (
                        <HiStar
                          key={i}
                          className={`${
                            i < Math.round(currentVendor.rating)
                              ? 'text-yellow-400 fill-current'
                              : 'text-gray-300 dark:text-gray-600'
                          }`}
                          size={20}
                        />
                      ))}
                    </div>
                    <span className="text-gray-600 dark:text-gray-400">
                      {currentVendor.rating.toFixed(1)} ({reviews.length} reviews)
                    </span>
                  </div>
                )}

                {currentVendor.businessDescription && (
                  <p className="text-gray-700 dark:text-gray-300 mb-4">
                    {currentVendor.businessDescription}
                  </p>
                )}

                <div className="flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
                  {currentVendor.city && currentVendor.country && (
                    <div className="flex items-center space-x-1">
                      <HiLocationMarker size={16} />
                      <span>
                        {currentVendor.city}, {currentVendor.country}
                      </span>
                    </div>
                  )}
                  {currentVendor.businessEmail && (
                    <div className="flex items-center space-x-1">
                      <HiMail size={16} />
                      <span>{currentVendor.businessEmail}</span>
                    </div>
                  )}
                  {currentVendor.phone && (
                    <div className="flex items-center space-x-1">
                      <HiPhone size={16} />
                      <span>{currentVendor.phone}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-md text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
                {stats.totalProducts}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Products</div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-md text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
                {stats.totalOrders}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Orders</div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-md text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
                {stats.revenue > 0 ? `$${stats.revenue.toFixed(0)}` : '$0'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Revenue</div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-md text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
                {currentVendor.rating.toFixed(1)}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Rating</div>
            </div>
          </div>
        )}

        {/* Products */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Products
            </h2>
            <Link to={`/products?vendorId=${currentVendor._id}`}>
              <Button variant="ghost">View All Products</Button>
            </Link>
          </div>

          {productsLoading ? (
            <Loader />
          ) : products.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {products.map((product, index) => (
                <ProductCard key={product._id} product={product} index={index} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg">
              <p className="text-gray-600 dark:text-gray-400">
                No products available from this vendor yet.
              </p>
            </div>
          )}
        </div>

        {/* Reviews */}
        {reviews.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
              Customer Reviews
            </h2>
            <div className="space-y-4">
              {reviews.slice(0, 10).map((review) => (
                <div
                  key={review._id}
                  className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-md"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="font-semibold text-gray-900 dark:text-white">
                        {review.userId?.name || 'Anonymous'}
                      </h4>
                      <div className="flex items-center space-x-1 mt-1">
                        {[...Array(5)].map((_, i) => (
                          <HiStar
                            key={i}
                            className={`${
                              i < review.rating
                                ? 'text-yellow-400 fill-current'
                                : 'text-gray-300 dark:text-gray-600'
                            }`}
                            size={16}
                          />
                        ))}
                      </div>
                    </div>
                    {review.isVerifiedPurchase && (
                      <span className="text-xs bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400 px-2 py-1 rounded-full flex items-center space-x-1">
                        <HiCheckCircle size={12} />
                        <span>Verified Purchase</span>
                      </span>
                    )}
                  </div>
                  {review.comment && (
                    <p className="text-gray-700 dark:text-gray-300 mt-2">
                      {review.comment}
                    </p>
                  )}
                  {review.productId && (
                    <Link
                      to={`/products/${review.productId._id}`}
                      className="text-sm text-blue-600 dark:text-blue-400 hover:underline mt-2 inline-block"
                    >
                      View Product: {review.productId?.name}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default VendorProfile;

