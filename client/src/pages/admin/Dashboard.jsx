import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  HiUsers,
  HiOfficeBuilding,
  HiCube,
  HiShoppingBag,
  HiCurrencyDollar,
  HiArrowRight,
} from "react-icons/hi";
import { HiExclamationTriangle } from "react-icons/hi2";
import MainLayout from "../../components/layout/MainLayout";
import Loader from "../../components/common/Loader";
import Button from "../../components/common/Button";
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
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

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
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalVendors: 0,
    pendingVendors: 0,
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [salesData, setSalesData] = useState([]);
  const [vendorStatusData, setVendorStatusData] = useState({});

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };

      // Fetch all stats
      const [usersRes, vendorsRes, productsRes, ordersRes] =
        await Promise.allSettled([
          axios
            .get(`${API_URL}/auth/users`, { headers })
            .catch(() => ({ data: { data: { users: [] } } })),
          axios.get(`${API_URL}/vendors?limit=1000`, { headers }),
          axios.get(`${API_URL}/products?limit=1000`, { headers }),
          axios.get(`${API_URL}/orders?limit=1000`, { headers }),
        ]);

      const users =
        usersRes.status === "fulfilled"
          ? usersRes.value.data.data?.users || []
          : [];
      const vendors =
        vendorsRes.status === "fulfilled"
          ? vendorsRes.value.data.data?.vendors || []
          : [];
      const products =
        productsRes.status === "fulfilled"
          ? productsRes.value.data.data?.products || []
          : [];
      const orders =
        ordersRes.status === "fulfilled"
          ? ordersRes.value.data.data?.orders || []
          : [];

      const pendingVendors = vendors.filter(
        (v) => v.status === "pending",
      ).length;
      const totalRevenue = orders
        .filter((o) => o.status === "delivered" && o.paymentStatus === "paid")
        .reduce((sum, o) => sum + (o.total || 0), 0);

      setStats({
        totalUsers: users.length,
        totalVendors: vendors.length,
        pendingVendors,
        totalProducts: products.length,
        totalOrders: orders.length,
        totalRevenue,
      });

      // Sales data (last 7 days)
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

      // Vendor status distribution
      setVendorStatusData({
        approved: vendors.filter((v) => v.status === "approved").length,
        pending: vendors.filter((v) => v.status === "pending").length,
        suspended: vendors.filter((v) => v.status === "suspended").length,
      });
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <MainLayout showSidebar>
        <Loader fullScreen message="Loading dashboard..." />
      </MainLayout>
    );
  }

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
        label: "Platform Sales ($)",
        data: salesData,
        borderColor: "rgb(59, 130, 246)",
        backgroundColor: "rgba(59, 130, 246, 0.1)",
        tension: 0.4,
      },
    ],
  };

  const vendorChartData = {
    labels: ["Approved", "Pending", "Suspended"],
    datasets: [
      {
        label: "Vendors",
        data: [
          vendorStatusData.approved || 0,
          vendorStatusData.pending || 0,
          vendorStatusData.suspended || 0,
        ],
        backgroundColor: [
          "rgba(34, 197, 94, 0.8)",
          "rgba(251, 191, 36, 0.8)",
          "rgba(239, 68, 68, 0.8)",
        ],
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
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
            Admin Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Platform overview and management
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Total Users
                </p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                  {stats.totalUsers}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
                <HiUsers
                  className="text-blue-600 dark:text-blue-400"
                  size={24}
                />
              </div>
            </div>
            <Link to="/admin/users">
              <Button
                variant="ghost"
                size="sm"
                className="mt-4"
                icon={<HiArrowRight />}
                iconPosition="right"
              >
                Manage Users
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
                  Total Vendors
                </p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                  {stats.totalVendors}
                </p>
                {stats.pendingVendors > 0 && (
                  <p className="text-xs text-orange-600 dark:text-orange-400 mt-1">
                    {stats.pendingVendors} pending approval
                  </p>
                )}
              </div>
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900/20 rounded-lg flex items-center justify-center">
                <HiOfficeBuilding
                  className="text-green-600 dark:text-green-400"
                  size={24}
                />
              </div>
            </div>
            <Link to="/admin/vendors">
              <Button
                variant="ghost"
                size="sm"
                className="mt-4"
                icon={<HiArrowRight />}
                iconPosition="right"
              >
                Manage Vendors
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
                  Total Products
                </p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                  {stats.totalProducts}
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/20 rounded-lg flex items-center justify-center">
                <HiCube
                  className="text-purple-600 dark:text-purple-400"
                  size={24}
                />
              </div>
            </div>
            <Link to="/admin/products">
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
                  Total Orders
                </p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                  {stats.totalOrders}
                </p>
              </div>
              <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/20 rounded-lg flex items-center justify-center">
                <HiShoppingBag
                  className="text-indigo-600 dark:text-indigo-400"
                  size={24}
                />
              </div>
            </div>
            <Link to="/admin/orders">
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
            transition={{ delay: 0.4 }}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Platform Revenue
                </p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                  ${stats.totalRevenue.toFixed(2)}
                </p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900/20 rounded-lg flex items-center justify-center">
                <HiCurrencyDollar
                  className="text-yellow-600 dark:text-yellow-400"
                  size={24}
                />
              </div>
            </div>
          </motion.div>

          {stats.pendingVendors > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="bg-orange-50 dark:bg-orange-900/20 border-2 border-orange-200 dark:border-orange-800 rounded-xl shadow-md p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-orange-600 dark:text-orange-400 font-medium">
                    Pending Approvals
                  </p>
                  <p className="text-3xl font-bold text-orange-600 dark:text-orange-400 mt-2">
                    {stats.pendingVendors}
                  </p>
                </div>
                <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/20 rounded-lg flex items-center justify-center">
                  <HiExclamationTriangle
                    className="text-orange-600 dark:text-orange-400"
                    size={24}
                  />
                </div>
              </div>
              <Link to="/admin/vendors?status=pending">
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  icon={<HiArrowRight />}
                  iconPosition="right"
                >
                  Review Now
                </Button>
              </Link>
            </motion.div>
          )}
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6"
          >
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              Platform Sales (Last 7 Days)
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
              Vendor Status Distribution
            </h2>
            <div className="h-64">
              <Doughnut data={vendorChartData} options={chartOptions} />
            </div>
          </motion.div>
        </div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6"
        >
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Link to="/admin/vendors?status=pending">
              <Button variant="outline" fullWidth>
                Review Vendors
              </Button>
            </Link>
            <Link to="/admin/categories">
              <Button variant="outline" fullWidth>
                Manage Categories
              </Button>
            </Link>
            <Link to="/admin/products">
              <Button variant="outline" fullWidth>
                View All Products
              </Button>
            </Link>
            <Link to="/admin/orders">
              <Button variant="outline" fullWidth>
                View All Orders
              </Button>
            </Link>
          </div>
        </motion.div>
      </div>
    </MainLayout>
  );
};

export default Dashboard;
