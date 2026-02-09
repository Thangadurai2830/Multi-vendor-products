import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  HiFilter,
  HiX,
  HiChevronDown,
  HiChevronUp,
} from 'react-icons/hi';
import MainLayout from '../../components/layout/MainLayout';
import Breadcrumb from '../../components/layout/Breadcrumb';
import ProductCard from '../../components/common/ProductCard';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Loader from '../../components/common/Loader';
import Pagination from '../../components/common/Pagination';
import SearchAutocomplete from '../../components/common/SearchAutocomplete';
import {
  fetchProducts,
  setFilters,
  clearFilters,
} from '../../store/slices/productSlice';
import { fetchVendors } from '../../store/slices/vendorSlice';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const ProductsPage = () => {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const { products, filters, pagination, isLoading } = useSelector(
    (state) => state.products
  );

  const [showSidebar, setShowSidebar] = useState(false);
  const [localSearch, setLocalSearch] = useState(filters.search || '');
  const [categories, setCategories] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [expandedFilters, setExpandedFilters] = useState({
    category: true,
    price: true,
    rating: true,
    vendor: true,
  });

  useEffect(() => {
    // Sync URL params with filters
    const category = searchParams.get('category');
    const search = searchParams.get('search');
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    const minRating = searchParams.get('minRating');
    const vendorId = searchParams.get('vendorId');
    const page = searchParams.get('page');
    const sortBy = searchParams.get('sortBy');

    const urlFilters = {
      ...(category && { category }),
      ...(search && { search }),
      ...(minPrice && { minPrice: parseFloat(minPrice) }),
      ...(maxPrice && { maxPrice: parseFloat(maxPrice) }),
      ...(minRating && { minRating: parseFloat(minRating) }),
      ...(vendorId && { vendorId }),
      ...(page && { page: parseInt(page) }),
      ...(sortBy && { sortBy }),
    };

    if (Object.keys(urlFilters).length > 0) {
      dispatch(setFilters(urlFilters));
    }

    // Fetch products
    dispatch(fetchProducts({ ...filters, ...urlFilters }));
  }, [dispatch, searchParams]);

  useEffect(() => {
    // Fetch categories
    const fetchCategories = async () => {
      try {
        const response = await axios.get(`${API_URL}/categories?flat=true&includeInactive=false`);
        setCategories(response.data.data.categories || []);
      } catch (error) {
        console.error('Failed to fetch categories:', error);
      }
    };

    // Fetch vendors
    const fetchVendorsList = async () => {
      try {
        const result = await dispatch(fetchVendors({ status: 'approved', limit: 100 }));
        if (result.payload?.vendors) {
          setVendors(result.payload.vendors);
        }
      } catch (error) {
        console.error('Failed to fetch vendors:', error);
      }
    };

    fetchCategories();
    fetchVendorsList();
  }, [dispatch]);

  useEffect(() => {
    // Fetch products when filters change
    dispatch(fetchProducts(filters));
  }, [dispatch, filters]);

  const handleSearch = (e) => {
    e.preventDefault();
    const newFilters = { ...filters, search: localSearch, page: 1 };
    dispatch(setFilters(newFilters));
    updateURLParams(newFilters);
  };

  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value, page: 1 };
    dispatch(setFilters(newFilters));
    updateURLParams(newFilters);
  };

  const handleClearFilters = () => {
    dispatch(clearFilters());
    setLocalSearch('');
    setSearchParams({});
  };

  const handlePageChange = (newPage) => {
    const newFilters = { ...filters, page: newPage };
    dispatch(setFilters(newFilters));
    updateURLParams(newFilters);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateURLParams = (newFilters) => {
    const params = {};
    if (newFilters.search) params.search = newFilters.search;
    if (newFilters.category) params.category = newFilters.category;
    if (newFilters.minPrice) params.minPrice = newFilters.minPrice;
    if (newFilters.maxPrice) params.maxPrice = newFilters.maxPrice;
    if (newFilters.minRating) params.minRating = newFilters.minRating;
    if (newFilters.vendorId) params.vendorId = newFilters.vendorId;
    if (newFilters.page > 1) params.page = newFilters.page;
    if (newFilters.sortBy && newFilters.sortBy !== 'date') params.sortBy = newFilters.sortBy;
    setSearchParams(params);
  };

  const toggleFilterSection = (section) => {
    setExpandedFilters((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const activeFiltersCount = [
    filters.category,
    filters.minPrice,
    filters.maxPrice,
    filters.minRating,
    filters.vendorId,
  ].filter(Boolean).length;

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Breadcrumb items={[{ label: 'Products', path: '/products' }]} />

        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            All Products
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Discover our wide range of products from verified vendors
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
          {/* Filter Sidebar */}
          <aside
            className={`${
              showSidebar ? 'translate-x-0' : '-translate-x-full'
            } lg:translate-x-0 fixed lg:sticky top-0 left-0 z-40 h-screen lg:h-auto lg:top-8 w-full sm:w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 p-4 sm:p-6 overflow-y-auto transition-transform duration-300 shadow-lg lg:shadow-none`}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Filters
                {activeFiltersCount > 0 && (
                  <span className="ml-2 text-sm text-blue-600 dark:text-blue-400">
                    ({activeFiltersCount})
                  </span>
                )}
              </h2>
              <button
                onClick={() => setShowSidebar(false)}
                className="lg:hidden text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              >
                <HiX size={24} />
              </button>
            </div>

            {/* Category Filter */}
            <div className="mb-6">
              <button
                onClick={() => toggleFilterSection('category')}
                className="w-full flex items-center justify-between text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-3 min-h-[44px] px-2 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <span>Category</span>
                {expandedFilters.category ? (
                  <HiChevronUp size={20} />
                ) : (
                  <HiChevronDown size={20} />
                )}
              </button>
              {expandedFilters.category && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="space-y-2 max-h-64 overflow-y-auto"
                >
                  <button
                    onClick={() => handleFilterChange('category', null)}
                    className={`w-full text-left px-3 py-2.5 min-h-[44px] rounded-lg text-sm sm:text-base ${
                      !filters.category
                        ? 'bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                    } transition-colors`}
                  >
                    All Categories
                  </button>
                  {categories.map((category) => (
                    <button
                      key={category._id}
                      onClick={() =>
                        handleFilterChange(
                          'category',
                          filters.category === category._id ? null : category._id
                        )
                      }
                      className={`w-full text-left px-3 py-2.5 min-h-[44px] rounded-lg text-sm sm:text-base ${
                        filters.category === category._id
                          ? 'bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                      } transition-colors`}
                    >
                      {category.name}
                    </button>
                  ))}
                </motion.div>
              )}
            </div>

            {/* Price Filter */}
            <div className="mb-6">
              <button
                onClick={() => toggleFilterSection('price')}
                className="w-full flex items-center justify-between text-lg font-semibold text-gray-900 dark:text-white mb-3"
              >
                <span>Price Range</span>
                {expandedFilters.price ? (
                  <HiChevronUp size={20} />
                ) : (
                  <HiChevronDown size={20} />
                )}
              </button>
              {expandedFilters.price && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="space-y-3"
                >
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Min Price ($)
                    </label>
                    <Input
                      type="number"
                      placeholder="0"
                      value={filters.minPrice || ''}
                      onChange={(e) =>
                        handleFilterChange('minPrice', e.target.value || null)
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Max Price ($)
                    </label>
                    <Input
                      type="number"
                      placeholder="10000"
                      value={filters.maxPrice || ''}
                      onChange={(e) =>
                        handleFilterChange('maxPrice', e.target.value || null)
                      }
                    />
                  </div>
                </motion.div>
              )}
            </div>

            {/* Rating Filter */}
            <div className="mb-6">
              <button
                onClick={() => toggleFilterSection('rating')}
                className="w-full flex items-center justify-between text-lg font-semibold text-gray-900 dark:text-white mb-3"
              >
                <span>Minimum Rating</span>
                {expandedFilters.rating ? (
                  <HiChevronUp size={20} />
                ) : (
                  <HiChevronDown size={20} />
                )}
              </button>
              {expandedFilters.rating && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="space-y-2"
                >
                  <button
                    onClick={() => handleFilterChange('minRating', null)}
                    className={`w-full text-left px-2 py-2 rounded text-sm ${
                      !filters.minRating
                        ? 'bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    Any Rating
                  </button>
                  {[4, 3, 2, 1].map((rating) => (
                    <button
                      key={rating}
                      onClick={() =>
                        handleFilterChange(
                          'minRating',
                          filters.minRating === rating ? null : rating
                        )
                      }
                      className={`w-full text-left px-2 py-2 rounded text-sm ${
                        filters.minRating === rating
                          ? 'bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                      }`}
                    >
                      {rating}+ Stars
                    </button>
                  ))}
                </motion.div>
              )}
            </div>

            {/* Vendor Filter */}
            <div className="mb-6">
              <button
                onClick={() => toggleFilterSection('vendor')}
                className="w-full flex items-center justify-between text-lg font-semibold text-gray-900 dark:text-white mb-3"
              >
                <span>Vendor</span>
                {expandedFilters.vendor ? (
                  <HiChevronUp size={20} />
                ) : (
                  <HiChevronDown size={20} />
                )}
              </button>
              {expandedFilters.vendor && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="space-y-2 max-h-64 overflow-y-auto"
                >
                  <button
                    onClick={() => handleFilterChange('vendorId', null)}
                    className={`w-full text-left px-2 py-2 rounded text-sm ${
                      !filters.vendorId
                        ? 'bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    All Vendors
                  </button>
                  {vendors.map((vendor) => (
                    <button
                      key={vendor._id}
                      onClick={() =>
                        handleFilterChange(
                          'vendorId',
                          filters.vendorId === vendor._id ? null : vendor._id
                        )
                      }
                      className={`w-full text-left px-2 py-2 rounded text-sm ${
                        filters.vendorId === vendor._id
                          ? 'bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                      }`}
                    >
                      {vendor.businessName}
                    </button>
                  ))}
                </motion.div>
              )}
            </div>

            <Button variant="outline" fullWidth onClick={handleClearFilters}>
              Clear All Filters
            </Button>
          </aside>

          {/* Main Content */}
          <div className="flex-1">
            {/* Search and Sort Bar */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 mb-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <form onSubmit={handleSearch}>
                    <SearchAutocomplete
                      value={localSearch}
                      onChange={setLocalSearch}
                      onSelect={(product) => {
                        window.location.href = `/products/${product._id}`;
                      }}
                      placeholder="Search products..."
                    />
                  </form>
                </div>
                <div className="flex gap-2">
                  <select
                    value={`${filters.sortBy || 'date'}-${filters.sortOrder || 'desc'}`}
                    onChange={(e) => {
                      const [sortBy, sortOrder] = e.target.value.split('-');
                      const newFilters = {
                        ...filters,
                        sortBy,
                        sortOrder,
                        page: 1,
                      };
                      dispatch(setFilters(newFilters));
                      updateURLParams(newFilters);
                    }}
                    className="px-4 py-3 sm:py-2.5 min-h-[44px] rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="date-desc">Newest First</option>
                    <option value="date-asc">Oldest First</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="rating-desc">Highest Rated</option>
                    <option value="name-asc">Name A-Z</option>
                    <option value="name-desc">Name Z-A</option>
                  </select>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowSidebar(!showSidebar)}
                    className="lg:hidden"
                    icon={<HiFilter />}
                  >
                    Filters
                  </Button>
                </div>
              </div>
            </div>

            {/* Results Count */}
            <div className="mb-4 text-sm text-gray-600 dark:text-gray-400">
              Showing {products.length} of {pagination.total} products
            </div>

            {/* Products Grid */}
            {isLoading ? (
              <Loader />
            ) : products.length > 0 ? (
              <>
                <motion.div
                  variants={staggerContainer}
                  initial="initial"
                  animate="animate"
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8"
                >
                  {products.map((product, index) => (
                    <motion.div key={product._id} variants={staggerItem}>
                      <ProductCard product={product} index={index} />
                    </motion.div>
                  ))}
                </motion.div>

                {/* Pagination */}
                <Pagination
                  currentPage={pagination.page}
                  totalPages={pagination.pages}
                  onPageChange={handlePageChange}
                />
              </>
            ) : (
              <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg">
                <p className="text-gray-600 dark:text-gray-400 text-lg mb-4">
                  No products found. Try adjusting your filters.
                </p>
                <Button variant="outline" onClick={handleClearFilters}>
                  Clear Filters
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Sidebar Overlay */}
      {showSidebar && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setShowSidebar(false)}
        />
      )}
    </MainLayout>
  );
};

export default ProductsPage;
