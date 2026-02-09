import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import {
  HiEye,
  HiShoppingCart,
  HiCurrencyDollar,
  HiTrendingUp,
  HiTrendingDown,
  HiChartBar,
} from "react-icons/hi";
import MainLayout from "../../components/layout/MainLayout";
import Breadcrumb from "../../components/layout/Breadcrumb";
import Loader from "../../components/common/Loader";
import { Line, Bar, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import analyticsService from "../../services/analyticsService";
import toast from "react-hot-toast";

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
);

const Analytics = () => {
  const dispatch = useDispatch();
  const [analytics, setAnalytics] = useState(null);
  const [performance, setPerformance] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [dateRange, setDateRange] = useState("30"); // days
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange, startDate, endDate]);

  const fetchAnalytics = async () => {
    setIsLoading(true);
    try {
      let start, end;

      if (startDate && endDate) {
        start = new Date(startDate);
        end = new Date(endDate);
      } else {
        const days = parseInt(dateRange);
        end = new Date();
        start = new Date();
        start.setDate(start.getDate() - days);
      }

      const [dashboardResponse, performanceResponse] = await Promise.all([
        analyticsService.getVendorDashboard(
          start.toISOString(),
          end.toISOString(),
        ),
        analyticsService.getVendorPerformance(
          start.toISOString(),
          end.toISOString(),
        ),
      ]);

      setAnalytics(dashboardResponse.data);
      setPerformance(performanceResponse.data);
    } catch (error) {
      console.error("Failed to fetch analytics:", error);
      toast.error("Failed to load analytics data");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDateRangeChange = (range) => {
    setDateRange(range);
    setStartDate("");
    setEndDate("");
  };

  // Prepare chart data
  const dailyStatsData = analytics?.dailyStats
    ? {
        labels: analytics.dailyStats.map((stat) => stat._id),
        datasets: [
          {
            label: "Product Views",
            data: analytics.dailyStats.map((stat) => stat.views),
            borderColor: "rgb(59, 130, 246)",
            backgroundColor: "rgba(59, 130, 246, 0.1)",
            tension: 0.4,
          },
          {
            label: "Add to Cart",
            data: analytics.dailyStats.map((stat) => stat.addToCart),
            borderColor: "rgb(16, 185, 129)",
            backgroundColor: "rgba(16, 185, 129, 0.1)",
            tension: 0.4,
          },
          {
            label: "Purchases",
            data: analytics.dailyStats.map((stat) => stat.purchases),
            borderColor: "rgb(245, 101, 101)",
            backgroundColor: "rgba(245, 101, 101, 0.1)",
            tension: 0.4,
          },
        ],
      }
    : null;

  const revenueData = analytics?.dailyStats
    ? {
        labels: analytics.dailyStats.map((stat) => stat._id),
        datasets: [
          {
            label: "Revenue",
            data: analytics.dailyStats.map((stat) => stat.revenue),
            backgroundColor: "rgba(16, 185, 129, 0.6)",
            borderColor: "rgb(16, 185, 129)",
            borderWidth: 1,
          },
        ],
      }
    : null;

  const conversionData = analytics?.overview
    ? {
        labels: ["Views to Cart", "Cart to Purchase"],
        datasets: [
          {
            data: [
              analytics.overview.cartConversionRate || 0,
              100 - (analytics.overview.cartConversionRate || 0),
            ],
            backgroundColor: ["rgb(16, 185, 129)", "rgb(229, 231, 235)"],
          },
        ],
      }
    : null;

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top",
      },
      tooltip: {
        mode: "index",
        intersect: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
      },
    },
  };

  if (isLoading) {
    return (
      <MainLayout showSidebar>
        <Loader fullScreen message="Loading analytics..." />
      </MainLayout>
    );
  }

  return (
    <MainLayout showSidebar>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Breadcrumb
          items={[
            { label: "Dashboard", path: "/vendor/dashboard" },
            { label: "Analytics", path: "/vendor/analytics" },
          ]}
        />

        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
            Analytics Dashboard
          </h1>

          {/* Date Range Selector */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Quick Range:
              </label>
              <select
                value={dateRange}
                onChange={(e) => handleDateRangeChange(e.target.value)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              >
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
                <option value="365">Last year</option>
                <option value="custom">Custom Range</option>
              </select>
            </div>

            {dateRange === "custom" && (
              <div className="flex items-center space-x-2">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                />
                <span className="text-gray-500">to</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                />
              </div>
            )}
          </div>
        </div>

        {/* Overview Stats */}
        {analytics?.overview && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    Product Views
                  </p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">
                    {analytics.overview.productViews.toLocaleString()}
                  </p>
                </div>
                <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                  <HiEye
                    className="text-blue-600 dark:text-blue-400"
                    size={24}
                  />
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    Add to Cart
                  </p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">
                    {analytics.overview.addToCartEvents.toLocaleString()}
                  </p>
                </div>
                <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-lg">
                  <HiShoppingCart
                    className="text-green-600 dark:text-green-400"
                    size={24}
                  />
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    Purchases
                  </p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">
                    {analytics.overview.purchases.toLocaleString()}
                  </p>
                </div>
                <div className="p-3 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                  <HiTrendingUp
                    className="text-purple-600 dark:text-purple-400"
                    size={24}
                  />
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    Revenue
                  </p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">
                    ${analytics.overview.revenue.toLocaleString()}
                  </p>
                  {analytics.overview.revenueGrowth !== undefined && (
                    <div className="flex items-center mt-1">
                      {analytics.overview.revenueGrowth >= 0 ? (
                        <HiTrendingUp
                          className="text-green-500 mr-1"
                          size={16}
                        />
                      ) : (
                        <HiTrendingDown
                          className="text-red-500 mr-1"
                          size={16}
                        />
                      )}
                      <span
                        className={`text-xs ${analytics.overview.revenueGrowth >= 0 ? "text-green-600" : "text-red-600"}`}
                      >
                        {Math.abs(analytics.overview.revenueGrowth)}%
                      </span>
                    </div>
                  )}
                </div>
                <div className="p-3 bg-yellow-100 dark:bg-yellow-900/20 rounded-lg">
                  <HiCurrencyDollar
                    className="text-yellow-600 dark:text-yellow-400"
                    size={24}
                  />
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* Growth Metrics */}
        {analytics?.overview &&
          (analytics.overview.viewsGrowth !== undefined ||
            analytics.overview.ordersGrowth !== undefined) && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {analytics.overview.viewsGrowth !== undefined && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                        Views Growth
                      </p>
                      <div className="flex items-center">
                        {analytics.overview.viewsGrowth >= 0 ? (
                          <HiTrendingUp
                            className="text-green-500 mr-2"
                            size={20}
                          />
                        ) : (
                          <HiTrendingDown
                            className="text-red-500 mr-2"
                            size={20}
                          />
                        )}
                        <p
                          className={`text-2xl font-bold ${analytics.overview.viewsGrowth >= 0 ? "text-green-600" : "text-red-600"}`}
                        >
                          {analytics.overview.viewsGrowth >= 0 ? "+" : ""}
                          {analytics.overview.viewsGrowth}%
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
              {analytics.overview.ordersGrowth !== undefined && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                        Orders Growth
                      </p>
                      <div className="flex items-center">
                        {analytics.overview.ordersGrowth >= 0 ? (
                          <HiTrendingUp
                            className="text-green-500 mr-2"
                            size={20}
                          />
                        ) : (
                          <HiTrendingDown
                            className="text-red-500 mr-2"
                            size={20}
                          />
                        )}
                        <p
                          className={`text-2xl font-bold ${analytics.overview.ordersGrowth >= 0 ? "text-green-600" : "text-red-600"}`}
                        >
                          {analytics.overview.ordersGrowth >= 0 ? "+" : ""}
                          {analytics.overview.ordersGrowth}%
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
              {analytics.overview.averageOrderValue && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                        Avg Order Value
                      </p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        $
                        {parseFloat(
                          analytics.overview.averageOrderValue,
                        ).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          )}

        {/* Conversion Rates */}
        {analytics?.overview && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Conversion Rates
              </h3>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      View to Purchase
                    </span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">
                      {analytics.overview.conversionRate}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{
                        width: `${Math.min(analytics.overview.conversionRate, 100)}%`,
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      Cart to Purchase
                    </span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">
                      {analytics.overview.cartConversionRate}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-green-600 h-2 rounded-full"
                      style={{
                        width: `${Math.min(analytics.overview.cartConversionRate, 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Conversion Funnel
              </h3>
              {conversionData && (
                <div className="h-64">
                  <Doughnut
                    data={conversionData}
                    options={{ maintainAspectRatio: false }}
                  />
                </div>
              )}
            </motion.div>
          </div>
        )}

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {dailyStatsData && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Activity Overview
              </h3>
              <div className="h-80">
                <Line data={dailyStatsData} options={chartOptions} />
              </div>
            </motion.div>
          )}

          {revenueData && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Revenue Trend
              </h3>
              <div className="h-80">
                <Bar data={revenueData} options={chartOptions} />
              </div>
            </motion.div>
          )}
        </div>

        {/* Top Products */}
        {analytics?.topProducts && analytics.topProducts.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-8"
          >
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Top Viewed Products
            </h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Product Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Views
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Add to Cart
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {analytics.topProducts.map((product, index) => (
                    <tr key={product._id || index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {product.productName || product._id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                        {product.views.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                        {product.addToCart?.toLocaleString() || 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {/* Vendor Performance Metrics */}
        {performance && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Performance Metrics
            </h2>

            {/* Order Metrics */}
            {performance.orderMetrics && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
              >
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Order Performance
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                      Total Orders
                    </p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {performance.orderMetrics.totalOrders}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                      Completed
                    </p>
                    <p className="text-2xl font-bold text-green-600">
                      {performance.orderMetrics.completedOrders}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                      Completion Rate
                    </p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {performance.orderMetrics.completionRate}%
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                      Avg Delivery
                    </p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {performance.orderMetrics.averageDeliveryTime.toFixed(1)}{" "}
                      days
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Customer Metrics */}
            {performance.customerMetrics && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
              >
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Customer Insights
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                      Unique Customers
                    </p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {performance.customerMetrics.uniqueCustomers}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                      Repeat Rate
                    </p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {performance.customerMetrics.repeatCustomerRate}%
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                      Avg Orders/Customer
                    </p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {performance.customerMetrics.averageOrdersPerCustomer}
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Product Performance */}
            {performance.productPerformance &&
              performance.productPerformance.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
                >
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    Product Performance
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                      <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Product ID
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Views
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Add to Cart
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Purchases
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Conversion
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {performance.productPerformance
                          .slice(0, 10)
                          .map((product, index) => {
                            const conversion =
                              product.views > 0
                                ? (
                                    (product.purchases / product.views) *
                                    100
                                  ).toFixed(2)
                                : 0;
                            return (
                              <tr key={product._id || index}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                  {product._id?.toString().substring(0, 8) ||
                                    "N/A"}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                                  {product.views.toLocaleString()}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                                  {product.addToCart.toLocaleString()}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                                  {product.purchases.toLocaleString()}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                                  {conversion}%
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )}
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default Analytics;
