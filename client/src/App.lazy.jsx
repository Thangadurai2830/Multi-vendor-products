import { lazy } from "react";

// Lazy load all route components for code splitting
export const HomePage = lazy(() => import("./pages/public/HomePage"));
export const ProductsPage = lazy(() => import("./pages/public/ProductsPage"));
export const ProductDetail = lazy(() => import("./pages/public/ProductDetail"));
export const VendorsPage = lazy(() => import("./pages/public/VendorsPage"));
export const VendorProfile = lazy(() => import("./pages/public/VendorProfile"));
export const CartPage = lazy(() => import("./pages/cart/CartPage"));
export const CheckoutPage = lazy(() => import("./pages/checkout/CheckoutPage"));

// Vendor Dashboard
export const VendorDashboard = lazy(() => import("./pages/vendor/Dashboard"));
export const ListProducts = lazy(
  () => import("./pages/vendor/Products/ListProducts"),
);
export const AddProduct = lazy(
  () => import("./pages/vendor/Products/AddProduct"),
);
export const EditProduct = lazy(
  () => import("./pages/vendor/Products/EditProduct"),
);
export const BulkUpload = lazy(
  () => import("./pages/vendor/Products/BulkUpload"),
);
export const OrderList = lazy(() => import("./pages/vendor/Orders/OrderList"));
export const OrderDetail = lazy(
  () => import("./pages/vendor/Orders/OrderDetail"),
);
export const Analytics = lazy(() => import("./pages/vendor/Analytics"));
export const Settings = lazy(() => import("./pages/vendor/Settings"));

// Admin Dashboard
export const AdminDashboard = lazy(() => import("./pages/admin/Dashboard"));
export const VendorList = lazy(
  () => import("./pages/admin/Vendors/VendorList"),
);
export const VendorApproval = lazy(
  () => import("./pages/admin/Vendors/VendorApproval"),
);
export const CategoryList = lazy(
  () => import("./pages/admin/Categories/CategoryList"),
);
export const AddCategory = lazy(
  () => import("./pages/admin/Categories/AddCategory"),
);
export const AllProducts = lazy(
  () => import("./pages/admin/Products/AllProducts"),
);
export const AllOrders = lazy(() => import("./pages/admin/Orders/AllOrders"));
export const AdminOrderDetail = lazy(
  () => import("./pages/admin/Orders/OrderDetail"),
);
export const UserList = lazy(() => import("./pages/admin/Users/UserList"));

// Auth Pages
export const Login = lazy(() => import("./pages/auth/Login"));
export const Register = lazy(() => import("./pages/auth/Register"));
export const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
export const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"));
export const VerifyEmail = lazy(() => import("./pages/auth/VerifyEmail"));
export const VendorRegister = lazy(() => import("./pages/auth/VendorRegister"));

// Public Pages
export const SearchPage = lazy(() => import("./pages/public/SearchPage"));
export const AboutPage = lazy(() => import("./pages/public/About"));
export const ContactPage = lazy(() => import("./pages/public/Contact"));
export const CareersPage = lazy(() => import("./pages/public/Careers"));
export const BlogPage = lazy(() => import("./pages/public/Blog"));
export const HelpPage = lazy(() => import("./pages/public/SupportHelp"));
export const ShippingPage = lazy(() => import("./pages/public/Shipping"));
export const ReturnsPage = lazy(() => import("./pages/public/Returns"));
export const FaqPage = lazy(() => import("./pages/public/Faq"));
export const PrivacyPage = lazy(() => import("./pages/public/Privacy"));
export const TermsPage = lazy(() => import("./pages/public/Terms"));
export const CookiesPage = lazy(() => import("./pages/public/Cookies"));
