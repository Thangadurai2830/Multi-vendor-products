import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  HiSearch,
  HiX,
  HiClock,
  HiTrendingUp,
  HiFilter,
  HiCube,
  HiOfficeBuilding,
  HiTag,
} from 'react-icons/hi';
import MainLayout from '../../components/layout/MainLayout';
import Breadcrumb from '../../components/layout/Breadcrumb';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import ProductCard from '../../components/common/ProductCard';
import VendorCard from '../../components/common/VendorCard';
import CategoryCard from '../../components/common/CategoryCard';
import Loader from '../../components/common/Loader';
import { staggerContainer, staggerItem } from '../../utils/animations';
import searchService from '../../services/searchService';
import { trackSearch } from '../../utils/analytics';
import toast from 'react-hot-toast';

const SearchPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get('q') || '';

  const [searchQuery, setSearchQuery] = useState(query);
  const [searchType, setSearchType] = useState('all'); // all, products, categories, vendors
  const [results, setResults] = useState({
    products: [],
    categories: [],
    vendors: [],
    total: 0,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const [popularSearches, setPopularSearches] = useState([]);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    // Load recent searches from localStorage
    const recent = JSON.parse(localStorage.getItem('recentSearches') || '[]');
    setRecentSearches(recent);

    // Load popular searches
    loadPopularSearches();

    // Perform search if query exists
    if (query) {
      performSearch(query);
    }
  }, []);

  useEffect(() => {
    if (query && query !== searchQuery) {
      setSearchQuery(query);
      performSearch(query);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const loadPopularSearches = async () => {
    try {
      const response = await searchService.getPopularSearches();
      setPopularSearches(response.data.searches || []);
    } catch (error) {
      console.error('Failed to load popular searches:', error);
    }
  };

  const saveRecentSearch = (query) => {
    if (!query || query.trim().length === 0) return;

    const recent = JSON.parse(localStorage.getItem('recentSearches') || '[]');
    const updated = [query, ...recent.filter((s) => s !== query)].slice(0, 10);
    localStorage.setItem('recentSearches', JSON.stringify(updated));
    setRecentSearches(updated);
  };

  const clearRecentSearches = () => {
    localStorage.removeItem('recentSearches');
    setRecentSearches([]);
  };

  const performSearch = async (query) => {
    if (!query || query.trim().length === 0) {
      setResults({ products: [], categories: [], vendors: [], total: 0 });
      return;
    }

    setIsLoading(true);
    try {
      const response = await searchService.search(query, {
        type: searchType,
        limit: 50,
      });

      setResults(response.data);
      saveRecentSearch(query);

      // Track search analytics (don't await to avoid blocking)
      searchService.trackSearch(query, response.data.total, {
        type: searchType,
      }).catch((err) => console.error('Analytics tracking failed:', err));

      // Track search event
      trackSearch(query, response.data.total);
    } catch (error) {
      console.error('Search failed:', error);
      toast.error('Search failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearchParams({ q: searchQuery.trim() });
    performSearch(searchQuery.trim());
  };

  const handleQuickSearch = (term) => {
    setSearchQuery(term);
    setSearchParams({ q: term });
    performSearch(term);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setSearchParams({});
    setResults({ products: [], categories: [], vendors: [], total: 0 });
  };

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-6 sm:py-8">
        <Breadcrumb
          items={[
            { label: 'Home', path: '/' },
            { label: 'Search', path: '/search' },
          ]}
        />

        {/* Search Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Search
          </h1>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="mb-6">
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products, categories, vendors..."
                  icon={<HiSearch />}
                  className="pr-12"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                  >
                    <HiX size={18} className="text-gray-400" />
                  </button>
                )}
              </div>
              <Button type="submit" variant="primary" size="md">
                Search
              </Button>
            </div>
          </form>

          {/* Search Type Tabs */}
          {query && (
            <div className="flex items-center space-x-2 mb-4 overflow-x-auto pb-2">
              <button
                onClick={() => setSearchType('all')}
                className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                  searchType === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                All ({results.total})
              </button>
              <button
                onClick={() => setSearchType('products')}
                className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                  searchType === 'products'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                Products ({results.products.length})
              </button>
              <button
                onClick={() => setSearchType('categories')}
                className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                  searchType === 'categories'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                Categories ({results.categories.length})
              </button>
              <button
                onClick={() => setSearchType('vendors')}
                className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                  searchType === 'vendors'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                Vendors ({results.vendors.length})
              </button>
            </div>
          )}
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex justify-center py-12">
            <Loader message="Searching..." />
          </div>
        )}

        {/* Search Results */}
        {!isLoading && query && (
          <>
            {/* Results Summary */}
            <div className="mb-6">
              <p className="text-gray-600 dark:text-gray-400">
                Found <span className="font-semibold text-gray-900 dark:text-white">{results.total}</span> results for "
                <span className="font-semibold text-gray-900 dark:text-white">{query}</span>"
              </p>
            </div>

            {/* Products Results */}
            {(searchType === 'all' || searchType === 'products') &&
              results.products.length > 0 && (
                <div className="mb-8">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
                      <HiCube className="mr-2" size={24} />
                      Products
                    </h2>
                    <Link to={`/products?search=${encodeURIComponent(query)}`}>
                      <Button variant="ghost" size="sm">
                        View All
                      </Button>
                    </Link>
                  </div>
                  <motion.div
                    variants={staggerContainer}
                    initial="initial"
                    animate="animate"
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                  >
                    {results.products.map((product, index) => (
                      <motion.div key={product._id} variants={staggerItem}>
                        <ProductCard product={product} index={index} />
                      </motion.div>
                    ))}
                  </motion.div>
                </div>
              )}

            {/* Categories Results */}
            {(searchType === 'all' || searchType === 'categories') &&
              results.categories.length > 0 && (
                <div className="mb-8">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center">
                    <HiTag className="mr-2" size={24} />
                    Categories
                  </h2>
                  <motion.div
                    variants={staggerContainer}
                    initial="initial"
                    animate="animate"
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
                  >
                    {results.categories.map((category, index) => (
                      <motion.div key={category._id} variants={staggerItem}>
                        <CategoryCard category={category} index={index} />
                      </motion.div>
                    ))}
                  </motion.div>
                </div>
              )}

            {/* Vendors Results */}
            {(searchType === 'all' || searchType === 'vendors') &&
              results.vendors.length > 0 && (
                <div className="mb-8">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center">
                    <HiOfficeBuilding className="mr-2" size={24} />
                    Vendors
                  </h2>
                  <motion.div
                    variants={staggerContainer}
                    initial="initial"
                    animate="animate"
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
                  >
                    {results.vendors.map((vendor, index) => (
                      <motion.div key={vendor._id} variants={staggerItem}>
                        <VendorCard vendor={vendor} index={index} />
                      </motion.div>
                    ))}
                  </motion.div>
                </div>
              )}

            {/* No Results */}
            {results.total === 0 && (
              <div className="text-center py-16">
                <HiSearch size={64} className="mx-auto text-gray-400 mb-4" />
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  No results found
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  Try adjusting your search terms or browse our categories
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Button variant="outline" onClick={handleClearSearch}>
                    Clear Search
                  </Button>
                  <Link to="/products">
                    <Button variant="primary">Browse Products</Button>
                  </Link>
                </div>

                {/* Suggestions */}
                {popularSearches.length > 0 && (
                  <div className="mt-8">
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                      Popular Searches
                    </h4>
                    <div className="flex flex-wrap gap-2 justify-center">
                      {popularSearches.slice(0, 8).map((term, index) => (
                        <button
                          key={index}
                          onClick={() => handleQuickSearch(term)}
                          className="px-4 py-2 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Empty State - Show Recent & Popular Searches */}
        {!isLoading && !query && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Recent Searches */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center">
                  <HiClock className="mr-2" size={20} />
                  Recent Searches
                </h2>
                {recentSearches.length > 0 && (
                  <button
                    onClick={clearRecentSearches}
                    className="text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                  >
                    Clear
                  </button>
                )}
              </div>
              {recentSearches.length > 0 ? (
                <div className="space-y-2">
                  {recentSearches.map((search, index) => (
                    <button
                      key={index}
                      onClick={() => handleQuickSearch(search)}
                      className="w-full text-left px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors flex items-center justify-between"
                    >
                      <span className="text-gray-700 dark:text-gray-300">{search}</span>
                      <HiSearch size={16} className="text-gray-400" />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                  No recent searches
                </p>
              )}
            </div>

            {/* Popular Searches */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center">
                <HiTrendingUp className="mr-2" size={20} />
                Popular Searches
              </h2>
              {popularSearches.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {popularSearches.map((search, index) => (
                    <button
                      key={index}
                      onClick={() => handleQuickSearch(search)}
                      className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                    >
                      {search}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                  Loading popular searches...
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default SearchPage;

