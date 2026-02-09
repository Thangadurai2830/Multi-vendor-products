import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import {
  HiStar,
  HiShoppingCart,
  HiHeart,
  HiShare,
  HiCheckCircle,
  HiMinus,
  HiPlus,
  HiArrowLeft,
  HiX,
} from "react-icons/hi";
import MainLayout from "../../components/layout/MainLayout";
import Breadcrumb from "../../components/layout/Breadcrumb";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import ImageGallery from "../../components/common/ImageGallery";
import VariantSelector from "../../components/common/VariantSelector";
import VendorInfoCard from "../../components/common/VendorInfoCard";
import ProductCarousel from "../../components/common/ProductCarousel";
import SEO from "../../components/seo/SEO";
import { fetchProductById } from "../../store/slices/productSlice";
import { addToCart } from "../../store/slices/cartSlice";
import {
  generateProductStructuredData,
  generateBreadcrumbStructuredData,
} from "../../utils/structuredData";
import { trackProductView, trackAddToCart } from "../../utils/analytics";
import toast from "react-hot-toast";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const ProductDetail = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { id } = useParams();
  const { currentProduct, isLoading } = useSelector((state) => state.products);

  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [variantPrice, setVariantPrice] = useState(null);
  const [variantQuantity, setVariantQuantity] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [reviewStats, setReviewStats] = useState({
    average: 0,
    total: 0,
    distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });

  useEffect(() => {
    if (id) {
      dispatch(fetchProductById(id));
    }
  }, [dispatch, id]);

  useEffect(() => {
    if (currentProduct) {
      // Initialize variant price and quantity
      setVariantPrice(currentProduct.price);
      setVariantQuantity(currentProduct.quantity);

      // Fetch reviews
      const fetchReviews = async () => {
        try {
          const response = await axios.get(
            `${API_URL}/reviews/product/${currentProduct._id}`,
          );
          const reviewsData = response.data.data.reviews || [];
          setReviews(reviewsData);

          // Calculate review statistics
          if (reviewsData.length > 0) {
            const total = reviewsData.length;
            const sum = reviewsData.reduce((acc, r) => acc + r.rating, 0);
            const average = sum / total;
            const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
            reviewsData.forEach((r) => {
              distribution[r.rating] = (distribution[r.rating] || 0) + 1;
            });

            setReviewStats({
              average,
              total,
              distribution,
            });
          }
        } catch (error) {
          console.error("Failed to fetch reviews:", error);
        }
      };

      // Fetch related products
      const fetchRelated = async () => {
        try {
          const response = await axios.get(`${API_URL}/products`, {
            params: {
              category: currentProduct.category?._id || currentProduct.category,
              limit: 12,
            },
          });
          setRelatedProducts(
            response.data.data.products.filter(
              (p) => p._id !== currentProduct._id,
            ),
          );
        } catch (error) {
          console.error("Failed to fetch related products:", error);
        }
      };

      fetchReviews();
      fetchRelated();

      // Track product view
      trackProductView(currentProduct);
    }
  }, [currentProduct]);

  // Get vendor info for structured data
  const currentVendor = currentProduct?.vendorId;

  // Generate structured data
  const productStructuredData =
    currentProduct && currentVendor
      ? generateProductStructuredData(currentProduct, currentVendor, reviews)
      : null;

  const breadcrumbItems = currentProduct
    ? [
        { name: "Home", url: window.location.origin },
        { name: "Products", url: `${window.location.origin}/products` },
        { name: currentProduct.name, url: window.location.href },
      ]
    : [];

  const breadcrumbStructuredData =
    generateBreadcrumbStructuredData(breadcrumbItems);

  const handleAddToCart = () => {
    const availableQuantity =
      variantQuantity !== null ? variantQuantity : currentProduct.quantity;

    if (availableQuantity === 0) {
      toast.error("Product is out of stock");
      return;
    }

    if (quantity > availableQuantity) {
      toast.error(`Only ${availableQuantity} items available`);
      return;
    }

    const productToAdd = {
      ...currentProduct,
      price: variantPrice !== null ? variantPrice : currentProduct.price,
      selectedVariant: selectedVariant,
    };

    dispatch(addToCart({ product: productToAdd, quantity }));
    trackAddToCart(productToAdd, quantity);
    toast.success("Product added to cart!");
  };

  const handleVariantChange = (variantData) => {
    setSelectedVariant(variantData);
    if (variantData.variant) {
      setVariantPrice(
        variantData.variant.price > 0
          ? currentProduct.price + variantData.variant.price
          : currentProduct.price,
      );
      setVariantQuantity(variantData.variant.quantity);
    }
  };

  const handleQuantityChange = (delta) => {
    const availableQuantity =
      variantQuantity !== null ? variantQuantity : currentProduct.quantity;
    const newQuantity = Math.max(
      1,
      Math.min(quantity + delta, availableQuantity),
    );
    setQuantity(newQuantity);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: currentProduct.name,
          text: currentProduct.description,
          url: window.location.href,
        });
      } catch (error) {
        // User cancelled or error occurred
      }
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied to clipboard!");
    }
  };

  if (isLoading || !currentProduct) {
    return (
      <MainLayout>
        <Loader fullScreen message="Loading product..." />
      </MainLayout>
    );
  }

  const displayPrice =
    variantPrice !== null ? variantPrice : currentProduct.price;
  const availableQuantity =
    variantQuantity !== null ? variantQuantity : currentProduct.quantity;
  const rating = currentProduct.rating || {};
  const averageRating = rating.averageRating || reviewStats.average || 0;
  const reviewCount = rating.reviewCount || reviewStats.total || 0;

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-6 sm:py-8">
        <Breadcrumb
          items={[
            { label: "Products", path: "/products" },
            {
              label: currentProduct.category?.name || "Category",
              path: `/products?category=${currentProduct.category?._id || currentProduct.category}`,
            },
            {
              label: currentProduct.name,
              path: `/products/${currentProduct._id}`,
            },
          ]}
        />

        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          icon={<HiArrowLeft />}
          className="mb-4"
        >
          Back
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Product Images with Gallery */}
          <div>
            <ImageGallery
              images={currentProduct.images || ["/placeholder-product.jpg"]}
              productName={currentProduct.name}
            />
          </div>

          {/* Product Info */}
          <div>
            <div className="mb-4">
              <Link
                to={`/vendors/${currentProduct.vendorId?._id || currentProduct.vendorId}`}
                className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
              >
                {currentProduct.vendorId?.businessName || "Vendor"}
              </Link>
            </div>

            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              {currentProduct.name}
            </h1>

            {averageRating > 0 && (
              <div className="flex items-center space-x-2 mb-4">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <HiStar
                      key={i}
                      className={`${
                        i < Math.round(averageRating)
                          ? "text-yellow-400 fill-current"
                          : "text-gray-300 dark:text-gray-600"
                      }`}
                      size={20}
                    />
                  ))}
                </div>
                <span className="text-gray-600 dark:text-gray-400">
                  {averageRating.toFixed(1)} ({reviewCount} reviews)
                </span>
              </div>
            )}

            <div className="flex items-baseline space-x-4 mb-6">
              <span className="text-4xl font-bold text-gray-900 dark:text-white">
                ${displayPrice.toFixed(2)}
              </span>
              {currentProduct.compareAtPrice &&
                currentProduct.compareAtPrice > displayPrice && (
                  <>
                    <span className="text-2xl text-gray-500 line-through">
                      ${currentProduct.compareAtPrice.toFixed(2)}
                    </span>
                    <span className="text-lg font-semibold text-red-600 dark:text-red-400">
                      Save{" "}
                      {Math.round(
                        ((currentProduct.compareAtPrice - displayPrice) /
                          currentProduct.compareAtPrice) *
                          100,
                      )}
                      %
                    </span>
                  </>
                )}
            </div>

            <div className="mb-6">
              <p className="text-gray-700 dark:text-gray-300 whitespace-pre-line">
                {currentProduct.description}
              </p>
            </div>

            {/* Variant Selector */}
            {currentProduct.variants && currentProduct.variants.length > 0 && (
              <div className="mb-6">
                <VariantSelector
                  variants={currentProduct.variants}
                  onVariantChange={handleVariantChange}
                  selectedVariant={selectedVariant}
                />
              </div>
            )}

            {/* Stock Status */}
            <div className="mb-6">
              {availableQuantity > 0 ? (
                <div className="flex items-center space-x-2 text-green-600 dark:text-green-400">
                  <HiCheckCircle size={20} />
                  <span className="font-medium">
                    In Stock ({availableQuantity} available)
                  </span>
                </div>
              ) : (
                <div className="flex items-center space-x-2 text-red-600 dark:text-red-400">
                  <HiX size={20} />
                  <span className="font-medium">Out of Stock</span>
                </div>
              )}
            </div>

            {/* Quantity Selector */}
            <div className="flex items-center space-x-4 mb-6">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Quantity:
              </span>
              <div className="flex items-center space-x-2 border border-gray-300 dark:border-gray-600 rounded-lg">
                <button
                  onClick={() => handleQuantityChange(-1)}
                  disabled={quantity <= 1}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50"
                >
                  <HiMinus size={20} />
                </button>
                <span className="px-4 py-2 font-medium">{quantity}</span>
                <button
                  onClick={() => handleQuantityChange(1)}
                  disabled={quantity >= availableQuantity}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50"
                >
                  <HiPlus size={20} />
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={handleAddToCart}
                disabled={availableQuantity === 0}
                icon={<HiShoppingCart />}
              >
                Add to Cart
              </Button>
              <Button variant="outline" size="lg" icon={<HiHeart />}>
                Wishlist
              </Button>
              <Button
                variant="outline"
                size="lg"
                icon={<HiShare />}
                onClick={handleShare}
              >
                Share
              </Button>
            </div>

            {/* Product Details */}
            <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
                Product Details
              </h3>
              <div className="space-y-2 text-sm">
                {currentProduct.sku && (
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">
                      SKU:
                    </span>
                    <span className="text-gray-900 dark:text-white">
                      {currentProduct.sku}
                    </span>
                  </div>
                )}
                {currentProduct.category && (
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">
                      Category:
                    </span>
                    <Link
                      to={`/products?category=${currentProduct.category._id || currentProduct.category}`}
                      className="text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      {currentProduct.category.name || "Category"}
                    </Link>
                  </div>
                )}
                {currentProduct.weight > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">
                      Weight:
                    </span>
                    <span className="text-gray-900 dark:text-white">
                      {currentProduct.weight} kg
                    </span>
                  </div>
                )}
                {currentProduct.dimensions && (
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">
                      Dimensions:
                    </span>
                    <span className="text-gray-900 dark:text-white">
                      {currentProduct.dimensions.length} ×{" "}
                      {currentProduct.dimensions.width} ×{" "}
                      {currentProduct.dimensions.height}{" "}
                      {currentProduct.dimensions.unit || "cm"}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Vendor Info Card */}
        <div className="mb-12">
          <VendorInfoCard vendor={currentProduct.vendorId} />
        </div>

        {/* Reviews Section */}
        {reviews.length > 0 && (
          <section className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Customer Reviews ({reviewCount})
              </h2>
            </div>

            {/* Review Statistics */}
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-md mb-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <div className="text-5xl font-bold text-gray-900 dark:text-white mb-2">
                    {averageRating.toFixed(1)}
                  </div>
                  <div className="flex items-center mb-4">
                    {[...Array(5)].map((_, i) => (
                      <HiStar
                        key={i}
                        className={`${
                          i < Math.round(averageRating)
                            ? "text-yellow-400 fill-current"
                            : "text-gray-300 dark:text-gray-600"
                        }`}
                        size={24}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Based on {reviewCount} review{reviewCount !== 1 ? "s" : ""}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-3">
                    Rating Distribution
                  </h4>
                  {[5, 4, 3, 2, 1].map((rating) => {
                    const count = reviewStats.distribution[rating] || 0;
                    const percentage =
                      reviewCount > 0 ? (count / reviewCount) * 100 : 0;
                    return (
                      <div
                        key={rating}
                        className="flex items-center space-x-2 mb-2"
                      >
                        <span className="text-sm text-gray-600 dark:text-gray-400 w-8">
                          {rating}★
                        </span>
                        <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-yellow-400 transition-all duration-300"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <span className="text-sm text-gray-600 dark:text-gray-400 w-8 text-right">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Reviews List */}
            <div className="space-y-4">
              {reviews.slice(0, 10).map((review) => (
                <motion.div
                  key={review._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-md"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="font-semibold text-gray-900 dark:text-white">
                        {review.userId?.name || "Anonymous"}
                      </h4>
                      <div className="flex items-center space-x-1 mt-1">
                        {[...Array(5)].map((_, i) => (
                          <HiStar
                            key={i}
                            className={`${
                              i < review.rating
                                ? "text-yellow-400 fill-current"
                                : "text-gray-300 dark:text-gray-600"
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
                  {review.images && review.images.length > 0 && (
                    <div className="flex space-x-2 mt-3">
                      {review.images.map((img, idx) => (
                        <img
                          key={idx}
                          src={img}
                          alt={`Review ${idx + 1}`}
                          className="w-20 h-20 object-cover rounded"
                        />
                      ))}
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* Related Products Carousel */}
        {relatedProducts.length > 0 && (
          <ProductCarousel
            products={relatedProducts}
            title="Related Products"
          />
        )}
      </div>
    </MainLayout>
  );
};

export default ProductDetail;
