import { createSlice } from '@reduxjs/toolkit';

// Load cart from localStorage
const loadCartFromStorage = () => {
  try {
    const cart = localStorage.getItem('cart');
    return cart ? JSON.parse(cart) : [];
  } catch (error) {
    console.error('Error loading cart from storage:', error);
    return [];
  }
};

// Save cart to localStorage
const saveCartToStorage = (cart) => {
  try {
    localStorage.setItem('cart', JSON.stringify(cart));
  } catch (error) {
    console.error('Error saving cart to storage:', error);
  }
};

const initialState = {
  items: loadCartFromStorage(),
  vendorId: null, // Current cart vendor (for multi-vendor support)
  isOpen: false,
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart: (state, action) => {
      const { product, quantity = 1, variant = null } = action.payload;

      // Check if cart is for different vendor
      if (state.vendorId && state.vendorId !== product.vendorId._id) {
        // Clear cart if different vendor
        state.items = [];
        state.vendorId = product.vendorId._id;
      } else if (!state.vendorId) {
        state.vendorId = product.vendorId._id;
      }

      // Check if product already exists in cart
      const existingItemIndex = state.items.findIndex(
        (item) =>
          item.productId === product._id &&
          JSON.stringify(item.variant) === JSON.stringify(variant)
      );

      if (existingItemIndex >= 0) {
        // Update quantity if item exists
        state.items[existingItemIndex].quantity += quantity;
      } else {
        // Add new item
        state.items.push({
          productId: product._id,
          productName: product.name,
          productImage: product.images?.[0] || null,
          price: variant?.price || product.price,
          quantity,
          variant,
          vendorId: product.vendorId._id,
          vendorName: product.vendorId.businessName,
        });
      }

      saveCartToStorage(state.items);
    },
    removeFromCart: (state, action) => {
      const itemId = action.payload;
      state.items = state.items.filter((item, index) => index !== itemId);

      // Clear vendor if cart is empty
      if (state.items.length === 0) {
        state.vendorId = null;
      }

      saveCartToStorage(state.items);
    },
    updateCartItemQuantity: (state, action) => {
      const { itemId, quantity } = action.payload;
      if (quantity <= 0) {
        state.items = state.items.filter((item, index) => index !== itemId);
      } else {
        state.items[itemId].quantity = quantity;
      }

      // Clear vendor if cart is empty
      if (state.items.length === 0) {
        state.vendorId = null;
      }

      saveCartToStorage(state.items);
    },
    clearCart: (state) => {
      state.items = [];
      state.vendorId = null;
      saveCartToStorage([]);
    },
    toggleCart: (state) => {
      state.isOpen = !state.isOpen;
    },
    openCart: (state) => {
      state.isOpen = true;
    },
    closeCart: (state) => {
      state.isOpen = false;
    },
    setVendorId: (state, action) => {
      state.vendorId = action.payload;
    },
  },
});

export const {
  addToCart,
  removeFromCart,
  updateCartItemQuantity,
  clearCart,
  toggleCart,
  openCart,
  closeCart,
  setVendorId,
} = cartSlice.actions;

// Selectors
export const selectCartItems = (state) => state.cart.items;
export const selectCartTotal = (state) => {
  return state.cart.items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );
};
export const selectCartItemCount = (state) => {
  return state.cart.items.reduce((count, item) => count + item.quantity, 0);
};
export const selectCartVendorId = (state) => state.cart.vendorId;
export const selectIsCartOpen = (state) => state.cart.isOpen;

export default cartSlice.reducer;

