import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import Header from './Header';
import Footer from './Footer';
import Sidebar from './Sidebar';
import Toast from '../common/Toast';
import { getCurrentUser } from '../../store/slices/authSlice';
import { closeSidebar } from '../../store/slices/uiSlice';
import { useSocket } from '../../hooks/useSocket';
import { pageTransition } from '../../utils/animations';

const MainLayout = ({ children, showSidebar = false }) => {
  const dispatch = useDispatch();
  const location = useLocation();
  const { isAuthenticated, token } = useSelector((state) => state.auth);

  // Initialize Socket.io connection
  useSocket();

  useEffect(() => {
    // Fetch current user if authenticated
    if (isAuthenticated && token) {
      dispatch(getCurrentUser());
    }
  }, [dispatch, isAuthenticated, token]);

  useEffect(() => {
    // Close sidebar on route change (mobile)
    if (window.innerWidth < 1024) {
      dispatch(closeSidebar());
    }
  }, [location.pathname, dispatch]);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      <Toast />
      <Header />

      <div className="flex flex-1">
        {/* Sidebar */}
        {showSidebar && isAuthenticated && <Sidebar />}

        {/* Main Content */}
        <main
          className={`
            flex-1 transition-all duration-300
            ${showSidebar ? 'lg:ml-0' : ''}
          `}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={pageTransition.initial}
              animate={pageTransition.animate}
              exit={pageTransition.exit}
              transition={pageTransition.transition}
              className="w-full"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <Footer />
    </div>
  );
};

export default MainLayout;

