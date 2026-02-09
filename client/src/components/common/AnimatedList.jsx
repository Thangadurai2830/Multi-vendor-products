import { motion } from 'framer-motion';
import { staggerContainer, staggerItem } from '../../utils/animations';

const AnimatedList = ({ children, className = '' }) => {
  return (
    <motion.div
      variants={staggerContainer}
      initial="initial"
      animate="animate"
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const AnimatedListItem = ({ children, index = 0, className = '' }) => {
  return (
    <motion.div
      variants={staggerItem}
      custom={index}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export default AnimatedList;

