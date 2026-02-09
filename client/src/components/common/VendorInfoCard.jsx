import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HiStar, HiLocationMarker, HiCheckCircle, HiArrowRight } from 'react-icons/hi';
import Button from './Button';

const VendorInfoCard = ({ vendor }) => {
  if (!vendor) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700"
    >
      <div className="flex items-start space-x-4 mb-4">
        <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex items-center justify-center flex-shrink-0">
          {vendor.logo ? (
            <img
              src={vendor.logo}
              alt={vendor.businessName}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-blue-600 dark:text-blue-400 text-2xl font-bold">
              {vendor.businessName?.charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-1">
            <Link
              to={`/vendors/${vendor._id}`}
              className="text-lg font-bold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              {vendor.businessName}
            </Link>
            {vendor.status === 'approved' && (
              <span className="bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400 text-xs font-bold px-2 py-1 rounded-full flex items-center space-x-1">
                <HiCheckCircle size={12} />
                <span>Verified</span>
              </span>
            )}
          </div>
          {vendor.rating > 0 && (
            <div className="flex items-center space-x-1 mb-2">
              <HiStar className="text-yellow-400 fill-current" size={16} />
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {vendor.rating.toFixed(1)} Rating
              </span>
            </div>
          )}
        </div>
      </div>

      {vendor.businessDescription && (
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
          {vendor.businessDescription}
        </p>
      )}

      {vendor.city && vendor.country && (
        <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-4">
          <HiLocationMarker size={16} className="mr-1" />
          <span>
            {vendor.city}, {vendor.country}
          </span>
        </div>
      )}

      <Link to={`/vendors/${vendor._id}`}>
        <Button variant="outline" size="sm" fullWidth icon={<HiArrowRight />} iconPosition="right">
          View Store
        </Button>
      </Link>
    </motion.div>
  );
};

export default VendorInfoCard;

