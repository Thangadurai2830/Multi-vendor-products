import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { HiStar, HiShoppingCart, HiEye, HiHeart } from "react-icons/hi";
import { useDispatch, useSelector } from "react-redux";
import { addToCart } from "../../store/slices/cartSlice";
import { trackAddToCart } from "../../utils/analytics";
import toast from "react-hot-toast";
import Button from "./Button";
import QuickViewModal from "./QuickViewModal";

const ProductCard = ({ product, index = 0 }) => {
  const dispatch = useDispatch();
  const [showQuickView, setShowQuickView] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const { isAuthenticated } = useSelector((state) => state.auth);

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (product.quantity === 0) {
      toast.error("Product is out of stock");
      return;
    }

    setIsAddingToCart(true);

    // Add animation delay for visual feedback
    setTimeout(() => {
      dispatch(addToCart({ product, quantity: 1 }));
      trackAddToCart(product, 1);
      toast.success("Product added to cart!", {
        icon: "🛒",
        style: {
          borderRadius: "10px",
          background: "#10b981",
          color: "#fff",
        },
      });
      setIsAddingToCart(false);
    }, 300);
  };

  const handleQuickView = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setShowQuickView(true);
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      toast.error("Please login to add items to wishlist");
      return;
    }

    setIsWishlisted(!isWishlisted);
    toast.success(
      isWishlisted ? "Removed from wishlist" : "Added to wishlist",
      {
        icon: isWishlisted ? "💔" : "❤️",
      },
    );
    // TODO: Implement wishlist API call
  };

  // Handle rating - could be from populated reviews or direct field
  const averageRating =
    product.rating?.averageRating || product.averageRating || 0;
  const reviewCount = product.rating?.reviewCount || product.reviewCount || 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, type: "spring", stiffness: 100 }}
      whileHover={{
        y: -8,
        scale: 1.02,
        transition: { duration: 0.2 },
      }}
      whileTap={{ scale: 0.98 }}
      className="bg-white dark:bg-gray-800 rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden group"
    >
      <Link to={`/products/${product._id}`}>
        <div className="relative overflow-hidden bg-gray-100 dark:bg-gray-700">
          <motion.div
            className="relative w-full h-64 overflow-hidden"
            whileHover={{ scale: 1.05 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            <img
              src={product.images?.[0] || "/placeholder-product.jpg"}
              alt={product.name}
              className="w-full h-full object-cover"
            />

            {/* Vendor Badge */}
            {product.vendorId?.businessName && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute top-2 left-2 bg-blue-600 text-white text-xs font-semibold px-2 py-1 rounded-md shadow-lg"
              >
                {product.vendorId.businessName}
              </motion.div>
            )}

            {/* Discount Badge */}
            {product.compareAtPrice &&
              product.compareAtPrice > product.price && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="absolute top-2 right-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg"
                >
                  {Math.round(
                    ((product.compareAtPrice - product.price) /
                      product.compareAtPrice) *
                      100,
                  )}
                  % OFF
                </motion.div>
              )}

            {/* Featured Badge */}
            {product.isFeatured && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="absolute top-2 left-2 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg"
              >
                ⭐ Featured
              </motion.div>
            )}

            {/* Wishlist Button */}
            <motion.button
              onClick={handleWishlist}
              className="absolute top-2 right-2 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm p-2 rounded-full shadow-lg hover:bg-white dark:hover:bg-gray-800 transition-colors z-10"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              aria-label="Add to wishlist"
            >
              <HiHeart
                className={`${
                  isWishlisted
                    ? "text-red-500 fill-current"
                    : "text-gray-600 dark:text-gray-300"
                } transition-colors`}
                size={20}
              />
            </motion.button>

            {/* Quick View Overlay - appears on hover */}
            <motion.div
              className="absolute inset-0 bg-black/40 flex items-center justify-center"
              initial={{ opacity: 0 }}
              whileHover={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
            >
              <motion.button
                onClick={handleQuickView}
                className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white px-6 py-3 rounded-lg font-medium hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors flex items-center space-x-2 shadow-xl"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <HiEye size={18} />
                <span>Quick View</span>
              </motion.button>
            </motion.div>
          </motion.div>
        </div>
      </Link>

      <div className="p-4">
        <Link to={`/products/${product._id}`}>
          <h3 className="font-semibold text-gray-900 dark:text-white mb-2 line-clamp-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            {product.name}
          </h3>
        </Link>

        {/* Rating Stars */}
        {averageRating > 0 && (
          <motion.div
            className="flex items-center space-x-1 mb-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: index * 0.05 }}
          >
            <div className="flex items-center">
              {[...Array(5)].map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: index * 0.05 + i * 0.05 }}
                >
                  <HiStar
                    className={`${
                      i < Math.round(averageRating)
                        ? "text-yellow-400 fill-current"
                        : "text-gray-300 dark:text-gray-600"
                    } transition-colors`}
                    size={16}
                  />
                </motion.div>
              ))}
            </div>
            <span className="text-xs text-gray-600 dark:text-gray-400 ml-1">
              ({reviewCount})
            </span>
          </motion.div>
        )}

        <div className="flex items-center justify-between mb-3">
          <div className="flex items-baseline space-x-2">
            <span className="text-xl font-bold text-gray-900 dark:text-white">
              ${product.price.toFixed(2)}
            </span>
            {product.compareAtPrice &&
              product.compareAtPrice > product.price && (
                <span className="text-sm text-gray-500 line-through">
                  ${product.compareAtPrice.toFixed(2)}
                </span>
              )}
          </div>
          {product.quantity === 0 && (
            <span className="text-xs text-red-600 dark:text-red-400 font-medium">
              Out of Stock
            </span>
          )}
        </div>

        <div className="flex gap-2">
          <motion.div
            className="flex-1"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Button
              variant="primary"
              size="sm"
              fullWidth
              onClick={handleAddToCart}
              disabled={product.quantity === 0 || isAddingToCart}
              icon={
                <AnimatePresence mode="wait">
                  {isAddingToCart ? (
                    <motion.div
                      key="loading"
                      initial={{ opacity: 0, rotate: -180 }}
                      animate={{ opacity: 1, rotate: 0 }}
                      exit={{ opacity: 0, rotate: 180 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="cart"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      <HiShoppingCart />
                    </motion.div>
                  )}
                </AnimatePresence>
              }
              className="min-h-[44px] sm:min-h-[36px] relative overflow-hidden"
            >
              <AnimatePresence>
                {isAddingToCart && (
                  <motion.div
                    className="absolute inset-0 bg-green-500"
                    initial={{ x: "-100%" }}
                    animate={{ x: 0 }}
                    exit={{ x: "100%" }}
                    transition={{ duration: 0.3 }}
                  />
                )}
              </AnimatePresence>
              <span className="hidden sm:inline relative z-10">
                {isAddingToCart ? "Adding..." : "Add to Cart"}
              </span>
              <span className="sm:hidden relative z-10">
                {isAddingToCart ? "..." : "Add"}
              </span>
            </Button>
          </motion.div>
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button
              variant="outline"
              size="sm"
              onClick={handleQuickView}
              icon={<HiEye />}
              className="flex-shrink-0 min-w-[44px] min-h-[44px] sm:min-h-[36px]"
              aria-label="Quick view"
            />
          </motion.div>
        </div>
      </div>

      <QuickViewModal
        product={product}
        isOpen={showQuickView}
        onClose={() => setShowQuickView(false)}
      />
    </motion.div>
  );
};

export default ProductCard;
