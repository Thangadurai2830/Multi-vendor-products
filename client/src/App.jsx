import { Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import AdminRoute from "./components/auth/AdminRoute";
import {
  HomePage,
  ProductsPage,
  ProductDetail,
  VendorsPage,
  VendorProfile,
  CartPage,
  CheckoutPage,
  VendorDashboard,
  ListProducts,
  AddProduct,
  EditProduct,
  BulkUpload,
  OrderList,
  OrderDetail,
  Analytics,
  Settings,
  AdminDashboard,
  VendorList,
  VendorApproval,
  CategoryList,
  AddCategory,
  AllProducts,
  AllOrders,
  AdminOrderDetail,
  UserList,
  Login,
  Register,
  VendorRegister,
  ForgotPassword,
  ResetPassword,
  VerifyEmail,
  SearchPage,
  AboutPage,
  ContactPage,
  CareersPage,
  BlogPage,
  HelpPage,
  ShippingPage,
  ReturnsPage,
  FaqPage,
  PrivacyPage,
  TermsPage,
  CookiesPage,
} from "./App.lazy";
import Chatbot from "./components/chat/Chatbot";
import Loader from "./components/common/Loader";
import { useAnalytics } from "./hooks/useAnalytics";

// Loading fallback – visible even if Tailwind fails (inline styles as backup)
const RouteLoader = () => (
  <div
    className="min-h-screen flex items-center justify-center"
    style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#f9fafb",
    }}
  >
    <Loader message="Loading page..." />
  </div>
);

function App() {
  // Initialize analytics
  useAnalytics();

  return (
    <>
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/vendors" element={<VendorsPage />} />
          <Route path="/vendors/:id" element={<VendorProfile />} />

          {/* Cart & Checkout Routes */}
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />

          {/* Company & Info Pages */}
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/careers" element={<CareersPage />} />
          <Route path="/blog" element={<BlogPage />} />

          {/* Support & Legal */}
          <Route path="/help" element={<HelpPage />} />
          <Route path="/shipping" element={<ShippingPage />} />
          <Route path="/returns" element={<ReturnsPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/cookies" element={<CookiesPage />} />

          {/* Vendor Dashboard Routes */}
          <Route path="/vendor/dashboard" element={<VendorDashboard />} />
          <Route path="/vendor/products" element={<ListProducts />} />
          <Route path="/vendor/products/add" element={<AddProduct />} />
          <Route path="/vendor/products/:id/edit" element={<EditProduct />} />
          <Route path="/vendor/products/bulk-upload" element={<BulkUpload />} />
          <Route path="/vendor/orders" element={<OrderList />} />
          <Route path="/vendor/orders/:id" element={<OrderDetail />} />
          <Route path="/vendor/analytics" element={<Analytics />} />
          <Route path="/vendor/settings" element={<Settings />} />

          {/* Admin Dashboard Routes – only role "admin" can access */}
          <Route path="/admin" element={<AdminRoute />}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="vendors" element={<VendorList />} />
            <Route path="vendors/:id" element={<VendorApproval />} />
            <Route path="categories" element={<CategoryList />} />
            <Route path="categories/add" element={<AddCategory />} />
            <Route path="categories/:id/edit" element={<AddCategory />} />
            <Route path="products" element={<AllProducts />} />
            <Route path="orders" element={<AllOrders />} />
            <Route path="orders/:id" element={<AdminOrderDetail />} />
            <Route path="users" element={<UserList />} />
          </Route>

          {/* Auth Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/vendor/register" element={<VendorRegister />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/verify-email/:token" element={<VerifyEmail />} />

          {/* Catch-all: unknown paths redirect to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <Chatbot />
    </>
  );
}

export default App;
