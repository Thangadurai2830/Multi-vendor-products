import { Link } from 'react-router-dom';
import { HiChevronRight } from 'react-icons/hi';
import { HiHome } from 'react-icons/hi';
import { motion } from 'framer-motion';

const Breadcrumb = ({ items = [] }) => {
  const breadcrumbItems = [
    { label: 'Home', path: '/', icon: HiHome },
    ...items,
  ];

  return (
    <nav className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400 mb-4">
      {breadcrumbItems.map((item, index) => {
        const isLast = index === breadcrumbItems.length - 1;
        const Icon = item.icon;

        return (
          <div key={index} className="flex items-center space-x-2">
            {index > 0 && (
              <HiChevronRight size={16} className="text-gray-400" />
            )}
            {isLast ? (
              <span className="font-medium text-gray-900 dark:text-gray-100 flex items-center gap-1">
                {Icon && <Icon size={16} />}
                {item.label}
              </span>
            ) : (
              <Link
                to={item.path}
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center gap-1"
              >
                {Icon && <Icon size={16} />}
                {item.label}
              </Link>
            )}
          </div>
        );
      })}
    </nav>
  );
};

export default Breadcrumb;

