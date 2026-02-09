import {
  initGA,
  trackPageView,
  trackEvent,
  trackProductView,
  trackAddToCart,
  trackPurchase,
} from '../../utils/analytics';

// Mock window.gtag
global.window = {
  ...global.window,
  gtag: jest.fn(),
  location: { pathname: '/test', search: '' },
};

// Mock fetch
global.fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    json: () => Promise.resolve({ success: true }),
  })
);

describe('Analytics Utils', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    delete global.window.dataLayer;
  });

  describe('initGA', () => {
    it('should initialize Google Analytics when GA_MEASUREMENT_ID is set', () => {
      process.env.VITE_GA_MEASUREMENT_ID = 'G-TEST123';
      
      const createElementSpy = jest.spyOn(document, 'createElement');
      const appendChildSpy = jest.spyOn(document.head, 'appendChild');

      initGA();

      expect(createElementSpy).toHaveBeenCalled();
      expect(appendChildSpy).toHaveBeenCalled();
    });

    it('should not initialize when GA_MEASUREMENT_ID is not set', () => {
      delete process.env.VITE_GA_MEASUREMENT_ID;
      
      const createElementSpy = jest.spyOn(document, 'createElement');
      initGA();

      expect(createElementSpy).not.toHaveBeenCalled();
    });
  });

  describe('trackPageView', () => {
    it('should track page view', () => {
      global.window.gtag = jest.fn();
      trackPageView('/test-page', 'Test Page');

      expect(global.window.gtag).toHaveBeenCalledWith(
        'config',
        expect.any(String),
        expect.objectContaining({
          page_path: '/test-page',
          page_title: 'Test Page',
        })
      );
    });
  });

  describe('trackEvent', () => {
    it('should track custom event', () => {
      global.window.gtag = jest.fn();
      trackEvent('test_event', { param1: 'value1' });

      expect(global.window.gtag).toHaveBeenCalledWith(
        'event',
        'test_event',
        expect.objectContaining({
          param1: 'value1',
        })
      );
    });
  });

  describe('trackProductView', () => {
    it('should track product view', () => {
      global.window.gtag = jest.fn();
      const product = {
        _id: 'product123',
        name: 'Test Product',
        price: 99.99,
        category: { name: 'Test Category' },
        vendorId: { _id: 'vendor123' },
      };

      trackProductView(product);

      expect(global.window.gtag).toHaveBeenCalled();
    });
  });

  describe('trackAddToCart', () => {
    it('should track add to cart event', () => {
      global.window.gtag = jest.fn();
      const product = {
        _id: 'product123',
        name: 'Test Product',
        price: 99.99,
        category: { name: 'Test Category' },
        vendorId: { _id: 'vendor123' },
      };

      trackAddToCart(product, 2);

      expect(global.window.gtag).toHaveBeenCalled();
    });
  });

  describe('trackPurchase', () => {
    it('should track purchase event', () => {
      global.window.gtag = jest.fn();
      const order = {
        _id: 'order123',
        orderId: 'ORD123',
        total: 199.99,
        items: [
          {
            product: { _id: 'product123', name: 'Product 1' },
            price: 99.99,
            quantity: 2,
          },
        ],
        vendorId: { _id: 'vendor123' },
        customerId: { _id: 'customer123' },
        paymentMethod: 'credit_card',
      };

      trackPurchase(order);

      expect(global.window.gtag).toHaveBeenCalled();
    });
  });
});
