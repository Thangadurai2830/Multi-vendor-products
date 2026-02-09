import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiShoppingCart } from 'react-icons/hi';

const CartAnimation = ({ trigger, onComplete }) => {
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (trigger) {
      setIsAnimating(true);
      const timer = setTimeout(() => {
        setIsAnimating(false);
        if (onComplete) onComplete();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [trigger, onComplete]);

  return (
    <AnimatePresence>
      {isAnimating && (
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0 }}
          className="fixed top-20 right-4 z-50 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg flex items-center space-x-2"
        >
          <motion.div
            animate={{ rotate: [0, -10, 10, -10, 0] }}
            transition={{ duration: 0.5 }}
          >
            <HiShoppingCart size={20} />
          </motion.div>
          <span className="font-medium">Added to cart!</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CartAnimation;

