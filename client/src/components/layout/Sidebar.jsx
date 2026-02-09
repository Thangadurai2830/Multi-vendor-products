import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  HiHome,
  HiCube,
  HiShoppingBag,
  HiUsers,
  HiCog,
  HiChartBar,
  HiDocumentText,
  HiOfficeBuilding,
  HiX,
} from 'react-icons/hi';
import { useSelector, useDispatch } from 'react-redux';
import { closeSidebar } from '../../store/slices/uiSlice';

const Sidebar = () => {
  const location = useLocation();
  const dispatch = useDispatch();
  const { role } = useSelector((state) => state.auth);
  const isSidebarOpen = useSelector((state) => state.ui.isSidebarOpen);

  const vendorMenuItems = [
    { name: 'Dashboard', path: '/vendor/dashboard', icon: HiHome },
    { name: 'Products', path: '/vendor/products', icon: HiCube },
    { name: 'Orders', path: '/vendor/orders', icon: HiShoppingBag },
    { name: 'Analytics', path: '/vendor/analytics', icon: HiChartBar },
    { name: 'Settings', path: '/vendor/settings', icon: HiCog },
  ];

  const adminMenuItems = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: HiHome },
    { name: 'Products', path: '/admin/products', icon: HiCube },
    { name: 'Vendors', path: '/admin/vendors', icon: HiOfficeBuilding },
    { name: 'Orders', path: '/admin/orders', icon: HiShoppingBag },
    { name: 'Users', path: '/admin/users', icon: HiUsers },
    { name: 'Reports', path: '/admin/reports', icon: HiDocumentText },
    { name: 'Settings', path: '/admin/settings', icon: HiCog },
  ];

  const customerMenuItems = [
    { name: 'My Orders', path: '/orders', icon: HiShoppingBag },
    { name: 'Wishlist', path: '/wishlist', icon: HiCube },
    { name: 'Settings', path: '/settings', icon: HiCog },
  ];

  const menuItems =
    role === 'vendor'
      ? vendorMenuItems
      : role === 'admin'
      ? adminMenuItems
      : customerMenuItems;

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  return (
    <>
      {/* Overlay for mobile */}
      {isSidebarOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => dispatch(closeSidebar())}
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{
          x: isSidebarOpen ? 0 : -280,
        }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className={`
          fixed left-0 top-0 h-full w-64 sm:w-72 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 z-50
          lg:static lg:translate-x-0
        `}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-800">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              {role === 'vendor'
                ? 'Vendor Panel'
                : role === 'admin'
                ? 'Admin Panel'
                : 'My Account'}
            </h2>
            <button
              onClick={() => dispatch(closeSidebar())}
              className="lg:hidden p-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
            >
              <HiX size={20} />
            </button>
          </div>

          {/* Menu Items */}
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {menuItems.map((item, index) => (
              <motion.div
                key={item.path}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Link
                  to={item.path}
                  onClick={() => {
                    if (window.innerWidth < 1024) {
                      dispatch(closeSidebar());
                    }
                  }}
                  className={`
                    flex items-center space-x-3 px-4 py-3 min-h-[44px] rounded-lg transition-all
                    ${
                      isActive(item.path)
                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }
                  `}
                >
                  <item.icon size={20} className="flex-shrink-0" />
                  <span className="font-medium">{item.name}</span>
                </Link>
              </motion.div>
            ))}
          </nav>
        </div>
      </motion.aside>
    </>
  );
};

export default Sidebar;

