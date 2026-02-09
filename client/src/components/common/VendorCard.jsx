import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HiStar, HiLocationMarker, HiCheckCircle } from 'react-icons/hi';
import Button from './Button';

const VendorCard = ({ vendor, index = 0 }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, type: 'spring', stiffness: 100 }}
      whileHover={{
        y: -8,
        scale: 1.02,
        transition: { duration: 0.2 },
      }}
      whileTap={{ scale: 0.98 }}
      className="bg-white dark:bg-gray-800 rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden"
    >
      <Link to={`/vendors/${vendor._id}`}>
        <div className="relative h-48 bg-gradient-to-br from-blue-500 to-purple-600">
          {vendor.banner ? (
            <img
              src={vendor.banner}
              alt={vendor.businessName}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-white text-2xl font-bold">
                {vendor.businessName?.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
          {vendor.status === 'approved' && (
            <div className="absolute top-2 right-2 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full flex items-center space-x-1">
              <HiCheckCircle size={12} />
              <span>Verified</span>
            </div>
          )}
        </div>
      </Link>

      <div className="p-4">
        <div className="flex items-start space-x-3 mb-3">
          <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white dark:border-gray-800 shadow-md -mt-8 bg-white dark:bg-gray-800 flex items-center justify-center">
            {vendor.logo ? (
              <img
                src={vendor.logo}
                alt={vendor.businessName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-blue-600 dark:text-blue-400 text-xl font-bold">
                {vendor.businessName?.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div className="flex-1">
            <Link to={`/vendors/${vendor._id}`}>
              <h3 className="font-bold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                {vendor.businessName}
              </h3>
            </Link>
            {vendor.rating > 0 && (
              <div className="flex items-center space-x-1 mt-1">
                <HiStar className="text-yellow-400 fill-current" size={14} />
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {vendor.rating.toFixed(1)}
                </span>
              </div>
            )}
          </div>
        </div>

        {vendor.businessDescription && (
          <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-3">
            {vendor.businessDescription}
          </p>
        )}

        {vendor.city && vendor.country && (
          <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-3">
            <HiLocationMarker size={16} className="mr-1" />
            <span>
              {vendor.city}, {vendor.country}
            </span>
          </div>
        )}

        <Link to={`/vendors/${vendor._id}`}>
          <Button variant="outline" size="sm" fullWidth>
            View Store
          </Button>
        </Link>
      </div>
    </motion.div>
  );
};

export default VendorCard;

