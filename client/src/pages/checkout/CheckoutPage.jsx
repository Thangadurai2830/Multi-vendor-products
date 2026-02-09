import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { motion, AnimatePresence } from "framer-motion";
import {
  HiCheckCircle,
  HiChevronRight,
  HiCreditCard,
  HiTruck,
  HiLocationMarker,
  HiLockClosed,
} from "react-icons/hi";
import MainLayout from "../../components/layout/MainLayout";
import Breadcrumb from "../../components/layout/Breadcrumb";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import Loader from "../../components/common/Loader";
import {
  selectCartItems,
  selectCartTotal,
  clearCart,
} from "../../store/slices/cartSlice";
import { trackBeginCheckout, trackPurchase } from "../../utils/analytics";
import toast from "react-hot-toast";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Validation schemas
const addressSchema = yup.object({
  fullName: yup.string().required("Full name is required"),
  phone: yup.string().required("Phone number is required"),
  address: yup.string().required("Address is required"),
  city: yup.string().required("City is required"),
  state: yup.string().required("State is required"),
  country: yup.string().required("Country is required"),
  postalCode: yup.string().required("Postal code is required"),
});

const checkoutSchema = yup.object({
  shippingAddress: addressSchema,
  billingAddress: addressSchema,
  useBillingAddress: yup.boolean(),
  shippingMethod: yup.string().required("Please select a shipping method"),
  paymentMethod: yup.string().required("Please select a payment method"),
  notes: yup.string(),
});

const CheckoutPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const cartItems = useSelector(selectCartItems);
  const subtotal = useSelector(selectCartTotal);
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);

  const [currentStep, setCurrentStep] = useState(1);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [shippingMethod, setShippingMethod] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [useBillingAddress, setUseBillingAddress] = useState(true);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm({
    resolver: yupResolver(checkoutSchema),
    defaultValues: {
      useBillingAddress: true,
    },
  });

  // Redirect if not authenticated or cart is empty
  if (!isAuthenticated) {
    navigate("/login", { state: { from: "/checkout" } });
    return null;
  }

  if (cartItems.length === 0) {
    navigate("/cart");
    return null;
  }

  const steps = [
    { id: 1, name: "Shipping Address", icon: HiLocationMarker },
    { id: 2, name: "Shipping Method", icon: HiTruck },
    { id: 3, name: "Payment", icon: HiCreditCard },
    { id: 4, name: "Review", icon: HiCheckCircle },
  ];

  // Calculate totals
  const taxRate = 0.1;
  const shippingMethods = [
    { id: "standard", name: "Standard Shipping", price: 10, days: "5-7" },
    { id: "express", name: "Express Shipping", price: 20, days: "2-3" },
    { id: "overnight", name: "Overnight Shipping", price: 35, days: "1" },
  ];

  const selectedShipping = shippingMethods.find((m) => m.id === shippingMethod);
  const shipping = selectedShipping?.price || 0;
  const tax = subtotal * taxRate;
  const total = subtotal + tax + shipping;

  // Track begin checkout when component mounts
  useEffect(() => {
    if (cartItems.length > 0) {
      trackBeginCheckout({
        items: cartItems,
        total: total,
      });
    }
  }, []);

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const onSubmit = async (data) => {
    setIsPlacingOrder(true);

    try {
      const vendorId = cartItems[0]?.vendorId;

      const orderData = {
        vendorId,
        items: cartItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
          variant: item.variant || null,
        })),
        paymentMethod,
        shippingMethod,
        shippingAddress: data.shippingAddress,
        billingAddress: useBillingAddress
          ? data.shippingAddress
          : data.billingAddress,
        notes: data.notes || "",
        tax,
        shipping,
      };

      const token = localStorage.getItem("token");
      const response = await axios.post(`${API_URL}/orders`, orderData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.data.success) {
        const order = response.data.data.order;

        // Track purchase
        trackPurchase(order);

        dispatch(clearCart());
        toast.success("Order placed successfully!");
        // Redirect to order confirmation page (to be created) or home
        navigate(`/order-success/${order._id}`);
      }
    } catch (error) {
      console.error("Order placement error:", error);
      toast.error(
        error.response?.data?.message ||
          "Failed to place order. Please try again.",
      );
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const handleStepSubmit = (e) => {
    e.preventDefault();
    if (currentStep === 1) {
      // Validate shipping address
      handleSubmit(() => {
        handleNext();
      })();
    } else if (currentStep === 2) {
      if (!shippingMethod) {
        toast.error("Please select a shipping method");
        return;
      }
      handleNext();
    } else if (currentStep === 3) {
      if (!paymentMethod) {
        toast.error("Please select a payment method");
        return;
      }
      handleNext();
    } else if (currentStep === 4) {
      handleSubmit(onSubmit)();
    }
  };

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-6 sm:py-8">
        <Breadcrumb
          items={[
            { label: "Cart", path: "/cart" },
            { label: "Checkout", path: "/checkout" },
          ]}
        />

        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            Checkout
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Complete your order in a few simple steps
          </p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center flex-1">
                <div className="flex flex-col items-center flex-1">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-colors ${
                      currentStep >= step.id
                        ? "bg-blue-600 border-blue-600 text-white"
                        : "bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-400"
                    }`}
                  >
                    {currentStep > step.id ? (
                      <HiCheckCircle size={24} />
                    ) : (
                      <step.icon size={24} />
                    )}
                  </div>
                  <span
                    className={`mt-2 text-sm font-medium ${
                      currentStep >= step.id
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-gray-500 dark:text-gray-400"
                    }`}
                  >
                    {step.name}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`flex-1 h-0.5 mx-4 ${
                      currentStep > step.id
                        ? "bg-blue-600"
                        : "bg-gray-300 dark:bg-gray-600"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleStepSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2">
              <AnimatePresence mode="wait">
                {/* Step 1: Shipping Address */}
                {currentStep === 1 && (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
                  >
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                      Shipping Address
                    </h2>

                    <div className="space-y-4">
                      <Input
                        label="Full Name"
                        {...register("shippingAddress.fullName")}
                        error={errors.shippingAddress?.fullName?.message}
                        required
                      />
                      <Input
                        label="Phone Number"
                        {...register("shippingAddress.phone")}
                        error={errors.shippingAddress?.phone?.message}
                        required
                      />
                      <Input
                        label="Address"
                        {...register("shippingAddress.address")}
                        error={errors.shippingAddress?.address?.message}
                        required
                      />
                      <div className="grid grid-cols-2 gap-4">
                        <Input
                          label="City"
                          {...register("shippingAddress.city")}
                          error={errors.shippingAddress?.city?.message}
                          required
                        />
                        <Input
                          label="State"
                          {...register("shippingAddress.state")}
                          error={errors.shippingAddress?.state?.message}
                          required
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <Input
                          label="Country"
                          {...register("shippingAddress.country")}
                          error={errors.shippingAddress?.country?.message}
                          required
                        />
                        <Input
                          label="Postal Code"
                          {...register("shippingAddress.postalCode")}
                          error={errors.shippingAddress?.postalCode?.message}
                          required
                        />
                      </div>
                    </div>

                    <div className="mt-6">
                      <label className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={useBillingAddress}
                          onChange={(e) =>
                            setUseBillingAddress(e.target.checked)
                          }
                          className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                          Use shipping address as billing address
                        </span>
                      </label>
                    </div>

                    {!useBillingAddress && (
                      <div className="mt-6">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                          Billing Address
                        </h3>
                        <div className="space-y-4">
                          <Input
                            label="Full Name"
                            {...register("billingAddress.fullName")}
                            error={errors.billingAddress?.fullName?.message}
                            required
                          />
                          <Input
                            label="Phone Number"
                            {...register("billingAddress.phone")}
                            error={errors.billingAddress?.phone?.message}
                            required
                          />
                          <Input
                            label="Address"
                            {...register("billingAddress.address")}
                            error={errors.billingAddress?.address?.message}
                            required
                          />
                          <div className="grid grid-cols-2 gap-4">
                            <Input
                              label="City"
                              {...register("billingAddress.city")}
                              error={errors.billingAddress?.city?.message}
                              required
                            />
                            <Input
                              label="State"
                              {...register("billingAddress.state")}
                              error={errors.billingAddress?.state?.message}
                              required
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <Input
                              label="Country"
                              {...register("billingAddress.country")}
                              error={errors.billingAddress?.country?.message}
                              required
                            />
                            <Input
                              label="Postal Code"
                              {...register("billingAddress.postalCode")}
                              error={errors.billingAddress?.postalCode?.message}
                              required
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}

                {/* Step 2: Shipping Method */}
                {currentStep === 2 && (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
                  >
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                      Shipping Method
                    </h2>

                    <div className="space-y-4">
                      {shippingMethods.map((method) => (
                        <label
                          key={method.id}
                          className={`block p-4 border-2 rounded-lg cursor-pointer transition-all ${
                            shippingMethod === method.id
                              ? "border-blue-600 bg-blue-50 dark:bg-blue-900/20"
                              : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                          }`}
                        >
                          <input
                            type="radio"
                            name="shippingMethod"
                            value={method.id}
                            checked={shippingMethod === method.id}
                            onChange={(e) => {
                              setShippingMethod(e.target.value);
                              setValue("shippingMethod", e.target.value);
                            }}
                            className="sr-only"
                          />
                          <div className="flex items-center justify-between">
                            <div>
                              <h3 className="font-semibold text-gray-900 dark:text-white">
                                {method.name}
                              </h3>
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                Estimated delivery: {method.days} business days
                              </p>
                            </div>
                            <span className="font-bold text-gray-900 dark:text-white">
                              ${method.price.toFixed(2)}
                            </span>
                          </div>
                        </label>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* Step 3: Payment */}
                {currentStep === 3 && (
                  <motion.div
                    key="step3"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
                  >
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                      Payment Method
                    </h2>

                    <div className="space-y-4">
                      {[
                        { id: "stripe", name: "Credit/Debit Card", icon: "💳" },
                        { id: "paypal", name: "PayPal", icon: "🔵" },
                        {
                          id: "cash_on_delivery",
                          name: "Cash on Delivery",
                          icon: "💵",
                        },
                        {
                          id: "bank_transfer",
                          name: "Bank Transfer",
                          icon: "🏦",
                        },
                      ].map((method) => (
                        <label
                          key={method.id}
                          className={`block p-4 border-2 rounded-lg cursor-pointer transition-all ${
                            paymentMethod === method.id
                              ? "border-blue-600 bg-blue-50 dark:bg-blue-900/20"
                              : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                          }`}
                        >
                          <input
                            type="radio"
                            name="paymentMethod"
                            value={method.id}
                            checked={paymentMethod === method.id}
                            onChange={(e) => {
                              setPaymentMethod(e.target.value);
                              setValue("paymentMethod", e.target.value);
                            }}
                            className="sr-only"
                          />
                          <div className="flex items-center space-x-3">
                            <span className="text-2xl">{method.icon}</span>
                            <span className="font-semibold text-gray-900 dark:text-white">
                              {method.name}
                            </span>
                            {method.id === "stripe" && (
                              <span className="ml-auto text-xs text-gray-500 dark:text-gray-400 flex items-center space-x-1">
                                <HiLockClosed size={14} />
                                <span>Secure</span>
                              </span>
                            )}
                          </div>
                        </label>
                      ))}
                    </div>

                    {paymentMethod === "stripe" && (
                      <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Stripe payment integration will be implemented here.
                          For now, you can select another payment method.
                        </p>
                      </div>
                    )}
                  </motion.div>
                )}

                {/* Step 4: Review */}
                {currentStep === 4 && (
                  <motion.div
                    key="step4"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
                  >
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                      Review Your Order
                    </h2>

                    <div className="space-y-6">
                      {/* Shipping Address Review */}
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                          Shipping Address
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {watch("shippingAddress.fullName")}
                          <br />
                          {watch("shippingAddress.address")}
                          <br />
                          {watch("shippingAddress.city")},{" "}
                          {watch("shippingAddress.state")}{" "}
                          {watch("shippingAddress.postalCode")}
                          <br />
                          {watch("shippingAddress.country")}
                        </p>
                      </div>

                      {/* Shipping Method Review */}
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                          Shipping Method
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {selectedShipping?.name} - $
                          {selectedShipping?.price.toFixed(2)}
                        </p>
                      </div>

                      {/* Payment Method Review */}
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                          Payment Method
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {paymentMethod === "stripe" && "Credit/Debit Card"}
                          {paymentMethod === "paypal" && "PayPal"}
                          {paymentMethod === "cash_on_delivery" &&
                            "Cash on Delivery"}
                          {paymentMethod === "bank_transfer" && "Bank Transfer"}
                        </p>
                      </div>

                      {/* Order Notes */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Order Notes (Optional)
                        </label>
                        <textarea
                          {...register("notes")}
                          rows={3}
                          className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="Special instructions for your order..."
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Navigation Buttons */}
              <div className="mt-6 flex justify-between">
                {currentStep > 1 && (
                  <Button variant="outline" onClick={handlePrevious}>
                    Previous
                  </Button>
                )}
                <div className="ml-auto">
                  {currentStep < steps.length ? (
                    <Button
                      variant="primary"
                      type="submit"
                      icon={<HiChevronRight />}
                      iconPosition="right"
                    >
                      Next Step
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="lg"
                      type="submit"
                      disabled={isPlacingOrder}
                      icon={<HiLockClosed />}
                    >
                      {isPlacingOrder ? "Placing Order..." : "Place Order"}
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Order Summary Sidebar */}
            <div className="lg:col-span-1">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 sticky top-8">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                  Order Summary
                </h2>

                <div className="space-y-3 mb-6">
                  {cartItems.map((item, index) => (
                    <div key={index} className="flex items-center space-x-3">
                      <img
                        src={item.productImage || "/placeholder-product.jpg"}
                        alt={item.productName}
                        className="w-16 h-16 object-cover rounded"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                          {item.productName}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Qty: {item.quantity} × ${item.price.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-gray-200 dark:border-gray-700 pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">
                      Subtotal
                    </span>
                    <span className="text-gray-900 dark:text-white">
                      ${subtotal.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">
                      Tax
                    </span>
                    <span className="text-gray-900 dark:text-white">
                      ${tax.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">
                      Shipping
                    </span>
                    <span className="text-gray-900 dark:text-white">
                      ${shipping.toFixed(2)}
                    </span>
                  </div>
                  <div className="border-t border-gray-200 dark:border-gray-700 pt-2 flex justify-between">
                    <span className="text-lg font-bold text-gray-900 dark:text-white">
                      Total
                    </span>
                    <span className="text-lg font-bold text-gray-900 dark:text-white">
                      ${total.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>

        {isPlacingOrder && (
          <Loader fullScreen message="Placing your order..." />
        )}
      </div>
    </MainLayout>
  );
};

export default CheckoutPage;
