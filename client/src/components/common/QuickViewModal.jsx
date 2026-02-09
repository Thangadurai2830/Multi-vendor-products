import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HiX,
  HiStar,
  HiShoppingCart,
  HiMinus,
  HiPlus,
  HiCheckCircle,
} from 'react-icons/hi';
import { useDispatch } from 'react-redux';
import { addToCart } from '../../store/slices/cartSlice';
import toast from 'react-hot-toast';
import Modal from './Modal';
import Button from './Button';

const QuickViewModal = ({ product, isOpen, onClose }) => {
  const dispatch = useDispatch();
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setQuantity(1);
      setSelectedImage(0);
    }
  }, [isOpen]);

  if (!product) return null;

  const handleAddToCart = () => {
    if (product.quantity === 0) {
      toast.error('Product is out of stock');
      return;
    }
    dispatch(addToCart({ product, quantity }));
    toast.success('Product added to cart!');
    onClose();
  };

  const handleQuantityChange = (delta) => {
    const newQuantity = Math.max(1, Math.min(quantity + delta, product.quantity || 1));
    setQuantity(newQuantity);
  };

  const averageRating = product.rating?.averageRating || product.averageRating || 0;
  const reviewCount = product.rating?.reviewCount || product.reviewCount || 0;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <div className="relative">
        <button
          onClick={onClose}
          className="absolute top-0 right-0 z-10 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
        >
          <HiX size={24} />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Product Images */}
          <div>
            <div className="aspect-square rounded-lg overflow-hidden mb-4 bg-gray-100 dark:bg-gray-800">
              <img
                src={product.images?.[selectedImage] || '/placeholder-product.jpg'}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>
            {product.images && product.images.length > 1 && (
              <div className="flex space-x-2 overflow-x-auto">
                {product.images.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 ${
                      selectedImage === index
                        ? 'border-blue-600'
                        : 'border-gray-200 dark:border-gray-700'
                    }`}
                  >
                    <img
                      src={image}
                      alt={`${product.name} ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div>
            <Link
              to={`/vendors/${product.vendorId?._id || product.vendorId}`}
              className="text-sm text-blue-600 dark:text-blue-400 hover:underline mb-2 inline-block"
            >
              {product.vendorId?.businessName || 'Vendor'}
            </Link>

            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              {product.name}
            </h2>

            {averageRating > 0 && (
              <div className="flex items-center space-x-2 mb-4">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <HiStar
                      key={i}
                      className={`${
                        i < Math.round(averageRating)
                          ? 'text-yellow-400 fill-current'
                          : 'text-gray-300 dark:text-gray-600'
                      }`}
                      size={18}
                    />
                  ))}
                </div>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {averageRating.toFixed(1)} ({reviewCount} reviews)
                </span>
              </div>
            )}

            <div className="flex items-baseline space-x-3 mb-4">
              <span className="text-3xl font-bold text-gray-900 dark:text-white">
                ${product.price.toFixed(2)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <>
                  <span className="text-xl text-gray-500 line-through">
                    ${product.compareAtPrice.toFixed(2)}
                  </span>
                  <span className="text-sm font-semibold text-red-600 dark:text-red-400">
                    Save{' '}
                    {Math.round(
                      ((product.compareAtPrice - product.price) /
                        product.compareAtPrice) *
                        100
                    )}
                    %
                  </span>
                </>
              )}
            </div>

            <p className="text-gray-700 dark:text-gray-300 mb-4 line-clamp-3">
              {product.description}
            </p>

            {/* Stock Status */}
            <div className="mb-4">
              {product.quantity > 0 ? (
                <div className="flex items-center space-x-2 text-green-600 dark:text-green-400">
                  <HiCheckCircle size={18} />
                  <span className="text-sm font-medium">
                    In Stock ({product.quantity} available)
                  </span>
                </div>
              ) : (
                <div className="flex items-center space-x-2 text-red-600 dark:text-red-400">
                  <HiX size={18} />
                  <span className="text-sm font-medium">Out of Stock</span>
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
                  <HiMinus size={18} />
                </button>
                <span className="px-4 py-2 font-medium">{quantity}</span>
                <button
                  onClick={() => handleQuantityChange(1)}
                  disabled={quantity >= product.quantity}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50"
                >
                  <HiPlus size={18} />
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={handleAddToCart}
                disabled={product.quantity === 0}
                icon={<HiShoppingCart />}
              >
                Add to Cart
              </Button>
              <Link to={`/products/${product._id}`} onClick={onClose}>
                <Button variant="outline" size="lg" fullWidth>
                  View Details
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default QuickViewModal;

