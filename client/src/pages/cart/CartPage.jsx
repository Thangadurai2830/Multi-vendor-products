import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  HiTrash,
  HiMinus,
  HiPlus,
  HiShoppingBag,
  HiArrowLeft,
  HiTag,
  HiX,
} from 'react-icons/hi';
import MainLayout from '../../components/layout/MainLayout';
import Breadcrumb from '../../components/layout/Breadcrumb';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import {
  selectCartItems,
  selectCartTotal,
  removeFromCart,
  updateCartItemQuantity,
  clearCart,
} from '../../store/slices/cartSlice';
import toast from 'react-hot-toast';

const CartPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const cartItems = useSelector(selectCartItems);
  const subtotal = useSelector(selectCartTotal);

  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);

  // Calculate totals
  const taxRate = 0.1; // 10% tax
  const shippingRate = subtotal > 100 ? 0 : 10; // Free shipping over $100
  const discount = appliedPromo?.discount || 0;
  const tax = (subtotal - discount) * taxRate;
  const shipping = subtotal > 100 ? 0 : shippingRate;
  const total = subtotal - discount + tax + shipping;

  const handleQuantityChange = (itemId, newQuantity) => {
    if (newQuantity <= 0) {
      dispatch(removeFromCart(itemId));
      toast.success('Item removed from cart');
    } else {
      dispatch(updateCartItemQuantity({ itemId, quantity: newQuantity }));
    }
  };

  const handleRemoveItem = (itemId) => {
    dispatch(removeFromCart(itemId));
    toast.success('Item removed from cart');
  };

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) {
      toast.error('Please enter a promo code');
      return;
    }

    setIsApplyingPromo(true);
    // Simulate promo code validation
    setTimeout(() => {
      // In real app, this would be an API call
      const validPromos = {
        SAVE10: { discount: subtotal * 0.1, code: 'SAVE10' },
        WELCOME20: { discount: subtotal * 0.2, code: 'WELCOME20' },
        FREESHIP: { discount: 0, code: 'FREESHIP', freeShipping: true },
      };

      const promo = validPromos[promoCode.toUpperCase()];
      if (promo) {
        setAppliedPromo(promo);
        toast.success('Promo code applied!');
      } else {
        toast.error('Invalid promo code');
      }
      setIsApplyingPromo(false);
    }, 500);
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoCode('');
    toast.success('Promo code removed');
  };

  if (cartItems.length === 0) {
    return (
      <MainLayout>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Breadcrumb items={[{ label: 'Cart', path: '/cart' }]} />

          <div className="text-center py-16">
            <HiShoppingBag size={64} className="mx-auto text-gray-400 mb-4" />
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Your cart is empty
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Looks like you haven't added anything to your cart yet.
            </p>
            <Link to="/products">
              <Button variant="primary" size="lg" icon={<HiShoppingBag />}>
                Continue Shopping
              </Button>
            </Link>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Breadcrumb items={[{ label: 'Cart', path: '/cart' }]} />

        <div className="mb-6">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            Shopping Cart
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            {cartItems.length} item{cartItems.length !== 1 ? 's' : ''} in your cart
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
              <div className="overflow-x-auto -mx-4 sm:mx-0">
                <table className="w-full min-w-[600px]">
                  <thead className="bg-gray-50 dark:bg-gray-900">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Product
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Price
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Quantity
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Total
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {cartItems.map((item, index) => (
                      <motion.tr
                        key={index}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{
                          delay: index * 0.05,
                          type: 'spring',
                          stiffness: 100,
                        }}
                        className="hover:bg-gray-50 dark:hover:bg-gray-700/50"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-4">
                            <Link to={`/products/${item.productId}`}>
                              <img
                                src={item.productImage || '/placeholder-product.jpg'}
                                alt={item.productName}
                                className="w-20 h-20 object-cover rounded-lg"
                              />
                            </Link>
                            <div>
                              <Link
                                to={`/products/${item.productId}`}
                                className="font-medium text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400"
                              >
                                {item.productName}
                              </Link>
                              {item.variant && (
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                  {item.variant.name}: {item.variant.value}
                                </p>
                              )}
                              <Link
                                to={`/vendors/${item.vendorId}`}
                                className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                              >
                                {item.vendorName}
                              </Link>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-gray-900 dark:text-white font-medium">
                            ${item.price.toFixed(2)}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => handleQuantityChange(index, item.quantity - 1)}
                              className="p-1 rounded border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                            >
                              <HiMinus size={16} />
                            </button>
                            <span className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded min-w-[3rem] text-center">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => handleQuantityChange(index, item.quantity + 1)}
                              className="p-1 rounded border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                            >
                              <HiPlus size={16} />
                            </button>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-gray-900 dark:text-white font-medium">
                            ${(item.price * item.quantity).toFixed(2)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleRemoveItem(index)}
                            className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
                          >
                            <HiTrash size={20} />
                          </button>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-4 flex justify-between">
              <Link to="/products">
                <Button variant="outline" icon={<HiArrowLeft />}>
                  Continue Shopping
                </Button>
              </Link>
              <Button
                variant="ghost"
                onClick={() => {
                  dispatch(clearCart());
                  toast.success('Cart cleared');
                }}
              >
                Clear Cart
              </Button>
            </div>
          </div>

          {/* Cart Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 sticky top-8">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                Order Summary
              </h2>

              {/* Promo Code */}
              <div className="mb-6">
                {!appliedPromo ? (
                  <div className="flex space-x-2">
                    <Input
                      placeholder="Promo code"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      icon={<HiTag />}
                      className="flex-1"
                    />
                    <Button
                      variant="outline"
                      onClick={handleApplyPromo}
                      disabled={isApplyingPromo}
                    >
                      Apply
                    </Button>
                  </div>
                ) : (
                  <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-green-800 dark:text-green-400">
                        {appliedPromo.code} Applied
                      </p>
                      {appliedPromo.discount > 0 && (
                        <p className="text-xs text-green-600 dark:text-green-500">
                          ${appliedPromo.discount.toFixed(2)} discount
                        </p>
                      )}
                    </div>
                    <button
                      onClick={handleRemovePromo}
                      className="text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-300"
                    >
                      <HiX size={18} />
                    </button>
                  </div>
                )}
              </div>

              {/* Summary Details */}
              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Subtotal</span>
                  <span className="text-gray-900 dark:text-white">${subtotal.toFixed(2)}</span>
                </div>
                {appliedPromo && appliedPromo.discount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-green-600 dark:text-green-400">Discount</span>
                    <span className="text-green-600 dark:text-green-400">
                      -${appliedPromo.discount.toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Tax</span>
                  <span className="text-gray-900 dark:text-white">${tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Shipping</span>
                  <span className="text-gray-900 dark:text-white">
                    {shipping === 0 ? (
                      <span className="text-green-600 dark:text-green-400">Free</span>
                    ) : (
                      `$${shipping.toFixed(2)}`
                    )}
                  </span>
                </div>
                <div className="border-t border-gray-200 dark:border-gray-700 pt-3 flex justify-between">
                  <span className="text-lg font-bold text-gray-900 dark:text-white">Total</span>
                  <span className="text-lg font-bold text-gray-900 dark:text-white">
                    ${total.toFixed(2)}
                  </span>
                </div>
              </div>

              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={() => navigate('/checkout')}
                icon={<HiShoppingBag />}
              >
                Proceed to Checkout
              </Button>

              <p className="text-xs text-gray-500 dark:text-gray-400 mt-4 text-center">
                Secure checkout with SSL encryption
              </p>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default CartPage;

