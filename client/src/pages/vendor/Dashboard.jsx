import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import {
  HiShoppingBag,
  HiCube,
  HiCurrencyDollar,
  HiArrowRight,
  HiPlus,
} from "react-icons/hi";
import { HiExclamationTriangle } from "react-icons/hi2";
import MainLayout from "../../components/layout/MainLayout";
import Loader from "../../components/common/Loader";
import Button from "../../components/common/Button";
import { fetchVendorDashboardStats } from "../../store/slices/vendorSlice";
import { fetchVendorProducts } from "../../store/slices/productSlice";
import axios from "axios";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js";
import { Line, Bar, Doughnut } from "react-chartjs-2";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
);

const Dashboard = () => {
  const dispatch = useDispatch();
  const { dashboardStats, isLoading: statsLoading } = useSelector(
    (state) => state.vendors,
  );
  const { products } = useSelector((state) => state.products);

  const [recentOrders, setRecentOrders] = useState([]);
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [salesData, setSalesData] = useState([]);

  useEffect(() => {
    dispatch(fetchVendorDashboardStats());
    dispatch(fetchVendorProducts({ limit: 100 }));
  }, [dispatch]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem("token");
        const headers = { Authorization: `Bearer ${token}` };

        // Fetch recent orders
        const ordersResponse = await axios.get(
          `${API_URL}/orders/vendor/my-vendor-orders?limit=5`,
          { headers },
        );
        setRecentOrders(ordersResponse.data.data.orders || []);

        // Fetch low stock products
        const lowStockResponse = await axios.get(
          `${API_URL}/products/vendor/my-products?limit=10`,
          { headers },
        );
        const allProducts = lowStockResponse.data.data.products || [];
        setLowStockProducts(allProducts.filter((p) => p.quantity < 10));

        // Fetch sales data for chart (last 7 days)
        const salesResponse = await axios.get(
          `${API_URL}/orders/vendor/my-vendor-orders?limit=100`,
          { headers },
        );
        const orders = salesResponse.data.data.orders || [];

        // Group by date
        const last7Days = [];
        for (let i = 6; i >= 0; i--) {
          const date = new Date();
          date.setDate(date.getDate() - i);
          last7Days.push(date.toISOString().split("T")[0]);
        }

        const salesByDate = last7Days.map((date) => {
          const dayOrders = orders.filter((order) => {
            const orderDate = new Date(order.createdAt)
              .toISOString()
              .split("T")[0];
            return orderDate === date;
          });
          return dayOrders.reduce((sum, order) => sum + (order.total || 0), 0);
        });

        setSalesData(salesByDate);
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      }
    };

    if (dashboardStats) {
      fetchData();
    }
  }, [dashboardStats]);

  if (statsLoading) {
    return (
      <MainLayout showSidebar>
        <Loader fullScreen message="Loading dashboard..." />
      </MainLayout>
    );
  }

  const stats = dashboardStats || {
    totalProducts: 0,
    totalOrders: 0,
    pendingOrders: 0,
    revenue: 0,
    recentOrders: 0,
    lowStockProducts: 0,
  };

  // Chart data
  const salesChartData = {
    labels: [
      "6 days ago",
      "5 days ago",
      "4 days ago",
      "3 days ago",
      "2 days ago",
      "Yesterday",
      "Today",
    ],
    datasets: [
      {
        label: "Sales ($)",
        data: salesData,
        borderColor: "rgb(59, 130, 246)",
        backgroundColor: "rgba(59, 130, 246, 0.1)",
        tension: 0.4,
      },
    ],
  };

  const ordersChartData = {
    labels: ["Pending", "Processing", "Shipped", "Delivered"],
    datasets: [
      {
        label: "Orders",
        data: [
          recentOrders.filter((o) => o.status === "pending").length,
          recentOrders.filter((o) => o.status === "processing").length,
          recentOrders.filter((o) => o.status === "shipped").length,
          recentOrders.filter((o) => o.status === "delivered").length,
        ],
        backgroundColor: [
          "rgba(251, 191, 36, 0.8)",
          "rgba(59, 130, 246, 0.8)",
          "rgba(139, 92, 246, 0.8)",
          "rgba(34, 197, 94, 0.8)",
        ],
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
      },
    },
  };

  return (
    <MainLayout showSidebar>
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-6 sm:py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Welcome back! Here's what's happening with your store.
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Total Products
                </p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                  {stats.totalProducts}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
                <HiCube
                  className="text-blue-600 dark:text-blue-400"
                  size={24}
                />
              </div>
            </div>
            <Link to="/vendor/products">
              <Button
                variant="ghost"
                size="sm"
                className="mt-4"
                icon={<HiArrowRight />}
                iconPosition="right"
              >
                Manage Products
              </Button>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Total Orders
                </p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                  {stats.totalOrders}
                </p>
                <p className="text-xs text-orange-600 dark:text-orange-400 mt-1">
                  {stats.pendingOrders} pending
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900/20 rounded-lg flex items-center justify-center">
                <HiShoppingBag
                  className="text-green-600 dark:text-green-400"
                  size={24}
                />
              </div>
            </div>
            <Link to="/vendor/orders">
              <Button
                variant="ghost"
                size="sm"
                className="mt-4"
                icon={<HiArrowRight />}
                iconPosition="right"
              >
                View Orders
              </Button>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Total Revenue
                </p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                  ${stats.revenue.toFixed(2)}
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/20 rounded-lg flex items-center justify-center">
                <HiCurrencyDollar
                  className="text-purple-600 dark:text-purple-400"
                  size={24}
                />
              </div>
            </div>
            <Link to="/vendor/analytics">
              <Button
                variant="ghost"
                size="sm"
                className="mt-4"
                icon={<HiArrowRight />}
                iconPosition="right"
              >
                View Analytics
              </Button>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Low Stock Alerts
                </p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                  {stats.lowStockProducts}
                </p>
              </div>
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/20 rounded-lg flex items-center justify-center">
                <HiExclamationTriangle
                  className="text-red-600 dark:text-red-400"
                  size={24}
                />
              </div>
            </div>
            {stats.lowStockProducts > 0 && (
              <Link to="/vendor/products?filter=lowStock">
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-4"
                  icon={<HiArrowRight />}
                  iconPosition="right"
                >
                  View Products
                </Button>
              </Link>
            )}
          </motion.div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6"
          >
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              Sales (Last 7 Days)
            </h2>
            <div className="h-64">
              <Line data={salesChartData} options={chartOptions} />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6"
          >
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              Order Status Distribution
            </h2>
            <div className="h-64">
              <Doughnut data={ordersChartData} options={chartOptions} />
            </div>
          </motion.div>
        </div>

        {/* Recent Orders & Low Stock */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Orders */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Recent Orders
              </h2>
              <Link to="/vendor/orders">
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<HiArrowRight />}
                  iconPosition="right"
                >
                  View All
                </Button>
              </Link>
            </div>
            {recentOrders.length > 0 ? (
              <div className="space-y-3">
                {recentOrders.map((order) => (
                  <Link
                    key={order._id}
                    to={`/vendor/orders/${order._id}`}
                    className="block p-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">
                          Order #{order.orderId}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          ${order.total.toFixed(2)} •{" "}
                          {new Date(order.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          order.status === "pending"
                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400"
                            : order.status === "processing"
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400"
                              : order.status === "shipped"
                                ? "bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400"
                                : "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400"
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-gray-600 dark:text-gray-400 text-center py-8">
                No recent orders
              </p>
            )}
          </motion.div>

          {/* Low Stock Products */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Low Stock Alerts
              </h2>
              <Link to="/vendor/products">
                <Button variant="ghost" size="sm" icon={<HiPlus />}>
                  Add Product
                </Button>
              </Link>
            </div>
            {lowStockProducts.length > 0 ? (
              <div className="space-y-3">
                {lowStockProducts.slice(0, 5).map((product) => (
                  <Link
                    key={product._id}
                    to={`/vendor/products/${product._id}/edit`}
                    className="block p-3 border border-red-200 dark:border-red-800 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {product.name}
                        </p>
                        <p className="text-sm text-red-600 dark:text-red-400">
                          Only {product.quantity} left in stock
                        </p>
                      </div>
                      <HiExclamationTriangle
                        className="text-red-600 dark:text-red-400"
                        size={20}
                      />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-gray-600 dark:text-gray-400 text-center py-8">
                All products are well stocked
              </p>
            )}
          </motion.div>
        </div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mt-8 bg-white dark:bg-gray-800 rounded-xl shadow-md p-6"
        >
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link to="/vendor/products/add">
              <Button variant="primary" fullWidth icon={<HiPlus />}>
                Add New Product
              </Button>
            </Link>
            <Link to="/vendor/orders">
              <Button variant="outline" fullWidth icon={<HiShoppingBag />}>
                View All Orders
              </Button>
            </Link>
            <Link to="/vendor/analytics">
              <Button variant="outline" fullWidth icon={<HiArrowRight />}>
                View Analytics
              </Button>
            </Link>
          </div>
        </motion.div>
      </div>
    </MainLayout>
  );
};

export default Dashboard;
