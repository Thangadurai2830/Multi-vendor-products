/**
 * Analytics Utility Functions
 * Handles Google Analytics and custom analytics tracking
 */
import { API_URL, GA_MEASUREMENT_ID } from '../config';

/**
 * Initialize Google Analytics
 */
export const initGA = () => {
  if (!GA_MEASUREMENT_ID || typeof window === 'undefined') return;

  // Load Google Analytics script
  const script1 = document.createElement('script');
  script1.async = true;
  script1.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(script1);

  const script2 = document.createElement('script');
  script2.innerHTML = `
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', '${GA_MEASUREMENT_ID}', {
      page_path: window.location.pathname,
    });
  `;
  document.head.appendChild(script2);
};

/**
 * Track page view
 */
export const trackPageView = (path, title) => {
  if (typeof window === 'undefined') return;

  // Google Analytics
  if (window.gtag) {
    window.gtag('config', GA_MEASUREMENT_ID, {
      page_path: path,
      page_title: title,
    });
  }

  // Custom analytics
  trackEvent('page_view', {
    path,
    title,
    timestamp: new Date().toISOString(),
  });
};

/**
 * Track custom event
 */
export const trackEvent = (eventName, eventParams = {}) => {
  if (typeof window === 'undefined') return;

  // Google Analytics
  if (window.gtag) {
    window.gtag('event', eventName, {
      ...eventParams,
      timestamp: new Date().toISOString(),
    });
  }

  // Send to custom analytics API
  sendToAnalyticsAPI(eventName, eventParams);
};

/**
 * Track product view
 */
export const trackProductView = (product) => {
  trackEvent('view_item', {
    currency: 'USD',
    value: product.price,
    items: [
      {
        item_id: product._id || product.id,
        item_name: product.name,
        item_category: product.category?.name || 'Uncategorized',
        price: product.price,
        quantity: 1,
      },
    ],
  });

  // Custom tracking
  trackEvent('product_view', {
    productId: product._id || product.id,
    productName: product.name,
    productPrice: product.price,
    productCategory: product.category?.name || product.category,
    vendorId: product.vendorId?._id || product.vendorId,
  });
};

/**
 * Track add to cart
 */
export const trackAddToCart = (product, quantity = 1) => {
  trackEvent('add_to_cart', {
    currency: 'USD',
    value: product.price * quantity,
    items: [
      {
        item_id: product._id || product.id,
        item_name: product.name,
        item_category: product.category?.name || 'Uncategorized',
        price: product.price,
        quantity: quantity,
      },
    ],
  });

  // Custom tracking
  trackEvent('add_to_cart', {
    productId: product._id || product.id,
    productName: product.name,
    productPrice: product.price,
    quantity: quantity,
    totalValue: product.price * quantity,
    vendorId: product.vendorId?._id || product.vendorId,
  });
};

/**
 * Track remove from cart
 */
export const trackRemoveFromCart = (product, quantity = 1) => {
  trackEvent('remove_from_cart', {
    currency: 'USD',
    value: product.price * quantity,
    items: [
      {
        item_id: product._id || product.id,
        item_name: product.name,
        item_category: product.category?.name || 'Uncategorized',
        price: product.price,
        quantity: quantity,
      },
    ],
  });
};

/**
 * Track purchase
 */
export const trackPurchase = (order) => {
  const items = order.items.map((item) => ({
    item_id: item.product?._id || item.productId,
    item_name: item.product?.name || item.name,
    item_category: item.product?.category?.name || 'Uncategorized',
    price: item.price,
    quantity: item.quantity,
  }));

  trackEvent('purchase', {
    transaction_id: order.orderId || order._id,
    value: order.total,
    currency: 'USD',
    tax: order.tax || 0,
    shipping: order.shipping || 0,
    items: items,
  });

  // Custom tracking
  trackEvent('purchase', {
    orderId: order.orderId || order._id,
    orderValue: order.total,
    itemCount: order.items.length,
    vendorId: order.vendorId?._id || order.vendorId,
    customerId: order.customerId?._id || order.customerId,
    paymentMethod: order.paymentMethod,
  });
};

/**
 * Track search
 */
export const trackSearch = (searchTerm, resultsCount) => {
  trackEvent('search', {
    search_term: searchTerm,
    results_count: resultsCount,
  });
};

/**
 * Track vendor view
 */
export const trackVendorView = (vendor) => {
  trackEvent('vendor_view', {
    vendorId: vendor._id || vendor.id,
    vendorName: vendor.businessName,
    vendorRating: vendor.rating,
  });
};

/**
 * Track user registration
 */
export const trackSignUp = (method = 'email') => {
  trackEvent('sign_up', {
    method: method,
  });
};

/**
 * Track user login
 */
export const trackLogin = (method = 'email') => {
  trackEvent('login', {
    method: method,
  });
};

/**
 * Track checkout start
 */
export const trackBeginCheckout = (cart) => {
  const items = cart.items.map((item) => ({
    item_id: item.product?._id || item.productId,
    item_name: item.product?.name || item.name,
    item_category: item.product?.category?.name || 'Uncategorized',
    price: item.price,
    quantity: item.quantity,
  }));

  trackEvent('begin_checkout', {
    currency: 'USD',
    value: cart.total || 0,
    items: items,
  });
};

/**
 * Send event to custom analytics API.
 * In development we skip the request unless VITE_ANALYTICS_BACKEND=true to avoid
 * ERR_CONNECTION_REFUSED when the backend is not running.
 */
const sendToAnalyticsAPI = async (eventName, eventParams) => {
  const sendInDev = import.meta.env.VITE_ANALYTICS_BACKEND === 'true';
  if (import.meta.env.DEV && !sendInDev) {
    return; // Don't call backend in dev – avoids POST net::ERR_CONNECTION_REFUSED
  }

  try {
    await fetch(`${API_URL}/analytics/track`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify({
        event: eventName,
        params: eventParams,
        timestamp: new Date().toISOString(),
        userId: localStorage.getItem('userId'),
        sessionId: getSessionId(),
      }),
    });
  } catch (_error) {
    // Backend unreachable – fail silently
  }
};

/**
 * Get or create session ID
 */
const getSessionId = () => {
  let sessionId = sessionStorage.getItem('analytics_session_id');
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('analytics_session_id', sessionId);
  }
  return sessionId;
};

/**
 * Set user properties
 */
export const setUserProperties = (userId, userProperties = {}) => {
  if (window.gtag) {
    window.gtag('set', 'user_properties', {
      user_id: userId,
      ...userProperties,
    });
  }
};

/**
 * Track vendor performance metrics
 */
export const trackVendorPerformance = (vendorId, metrics = {}) => {
  trackEvent('vendor_performance', {
    vendorId,
    ...metrics,
  });
};

/**
 * Track order completion
 */
export const trackOrderCompletion = (order) => {
  trackEvent('order_completion', {
    orderId: order.orderId || order._id,
    vendorId: order.vendorId?._id || order.vendorId,
    customerId: order.customerId?._id || order.customerId,
    orderValue: order.total,
    deliveryTime: order.deliveredAt && order.createdAt
      ? (new Date(order.deliveredAt) - new Date(order.createdAt)) / (1000 * 60 * 60 * 24) // days
      : null,
  });
};

/**
 * Track vendor dashboard view
 */
export const trackVendorDashboardView = (vendorId) => {
  trackEvent('vendor_dashboard_view', {
    vendorId,
  });
};


