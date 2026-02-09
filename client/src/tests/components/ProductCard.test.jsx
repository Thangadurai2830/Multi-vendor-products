import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { configureStore } from "@reduxjs/toolkit";
import ProductCard from "../../components/common/ProductCard";
import productSlice from "../../store/slices/productSlice";
import cartSlice from "../../store/slices/cartSlice";

const createMockStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      products: productSlice,
      cart: cartSlice,
    },
    preloadedState: initialState,
  });
};

const renderWithProviders = (
  component,
  { initialState = {}, ...renderOptions } = {},
) => {
  const store = createMockStore(initialState);
  const Wrapper = ({ children }) => (
    <Provider store={store}>
      <BrowserRouter>{children}</BrowserRouter>
    </Provider>
  );

  return {
    store,
    ...render(component, { wrapper: Wrapper, ...renderOptions }),
  };
};

describe("ProductCard Component", () => {
  const mockProduct = {
    _id: "product123",
    name: "Test Product",
    price: 99.99,
    images: ["https://example.com/image.jpg"],
    rating: {
      averageRating: 4.5,
      reviewCount: 10,
    },
    vendorId: {
      _id: "vendor123",
      businessName: "Test Vendor",
    },
    category: {
      _id: "cat123",
      name: "Test Category",
    },
  };

  it("renders product information", () => {
    renderWithProviders(<ProductCard product={mockProduct} />);

    expect(screen.getByText("Test Product")).toBeInTheDocument();
    expect(screen.getByText("$99.99")).toBeInTheDocument();
  });

  it("displays product image", () => {
    renderWithProviders(<ProductCard product={mockProduct} />);

    const image = screen.getByAltText("Test Product");
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute("src", "https://example.com/image.jpg");
  });

  it("shows rating when available", () => {
    renderWithProviders(<ProductCard product={mockProduct} />);

    expect(screen.getByText("4.5")).toBeInTheDocument();
    expect(screen.getByText("(10)")).toBeInTheDocument();
  });

  it("handles missing rating gracefully", () => {
    const productWithoutRating = { ...mockProduct, rating: null };
    renderWithProviders(<ProductCard product={productWithoutRating} />);

    expect(screen.getByText("Test Product")).toBeInTheDocument();
  });
});
