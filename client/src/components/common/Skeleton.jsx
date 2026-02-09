import { motion } from 'framer-motion';

const Skeleton = ({ className = '', variant = 'default' }) => {
  const baseClasses = 'bg-gray-200 dark:bg-gray-700 rounded animate-pulse';

  const variants = {
    default: baseClasses,
    text: `${baseClasses} h-4`,
    title: `${baseClasses} h-8`,
    avatar: `${baseClasses} rounded-full`,
    image: `${baseClasses} aspect-square`,
    card: `${baseClasses} h-64`,
  };

  return (
    <motion.div
      className={variants[variant] || baseClasses}
      animate={{
        opacity: [0.5, 1, 0.5],
      }}
      transition={{
        duration: 1.5,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
    />
  );
};

export const SkeletonCard = () => {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 space-y-4">
      <Skeleton variant="image" className="w-full h-48" />
      <Skeleton variant="title" className="w-3/4" />
      <Skeleton variant="text" className="w-full" />
      <Skeleton variant="text" className="w-2/3" />
    </div>
  );
};

export const SkeletonTable = ({ rows = 5, columns = 4 }) => {
  return (
    <div className="space-y-3">
      {[...Array(rows)].map((_, i) => (
        <div key={i} className="flex space-x-4">
          {[...Array(columns)].map((_, j) => (
            <Skeleton key={j} variant="text" className="flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
};

export default Skeleton;

