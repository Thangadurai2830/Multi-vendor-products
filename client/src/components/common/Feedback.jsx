import { motion, AnimatePresence } from "framer-motion";
import { HiCheckCircle, HiXCircle, HiInformationCircle } from "react-icons/hi";
import { HiExclamationTriangle } from "react-icons/hi2";

const Feedback = ({
  type = "success",
  message,
  isVisible,
  onClose,
  duration = 3000,
}) => {
  const icons = {
    success: HiCheckCircle,
    error: HiXCircle,
    info: HiInformationCircle,
    warning: HiExclamationTriangle,
  };

  const colors = {
    success:
      "bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-400",
    error:
      "bg-red-50 border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400",
    info: "bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-400",
    warning:
      "bg-yellow-50 border-yellow-200 text-yellow-800 dark:bg-yellow-900/20 dark:border-yellow-800 dark:text-yellow-400",
  };

  const Icon = icons[type];

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg border-2 shadow-lg flex items-center space-x-3 ${colors[type]}`}
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
          >
            <Icon size={24} />
          </motion.div>
          <p className="font-medium">{message}</p>
          {onClose && (
            <button
              onClick={onClose}
              className="ml-4 hover:opacity-70 transition-opacity"
            >
              ×
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default Feedback;
