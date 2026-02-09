import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

const VariantSelector = ({ variants, onVariantChange, selectedVariant }) => {
  const [selectedVariants, setSelectedVariants] = useState({});

  // Group variants by name (e.g., Size, Color)
  const groupedVariants = variants?.reduce((acc, variant) => {
    if (!acc[variant.name]) {
      acc[variant.name] = [];
    }
    acc[variant.name].push(variant);
    return acc;
  }, {}) || {};

  useEffect(() => {
    if (selectedVariant) {
      // Initialize with selected variant if provided
      const initial = {};
      Object.keys(groupedVariants).forEach((name) => {
        const variant = groupedVariants[name].find(
          (v) => v.value === selectedVariant[name]
        );
        if (variant) {
          initial[name] = variant.value;
        }
      });
      setSelectedVariants(initial);
    }
  }, [selectedVariant, groupedVariants]);

  const handleVariantSelect = (variantName, variantValue) => {
    const newSelected = {
      ...selectedVariants,
      [variantName]: variantValue,
    };
    setSelectedVariants(newSelected);

    // Find the complete variant object
    const variant = groupedVariants[variantName].find(
      (v) => v.value === variantValue
    );

    if (onVariantChange && variant) {
      onVariantChange({
        ...newSelected,
        variant: variant,
        price: variant.price || 0,
        quantity: variant.quantity || 0,
      });
    }
  };

  if (!variants || variants.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      {Object.entries(groupedVariants).map(([variantName, variantOptions]) => (
        <div key={variantName}>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {variantName}:
            {selectedVariants[variantName] && (
              <span className="ml-2 text-blue-600 dark:text-blue-400 font-semibold">
                {selectedVariants[variantName]}
              </span>
            )}
          </label>
          <div className="flex flex-wrap gap-2">
            {variantOptions.map((variant, index) => {
              const isSelected = selectedVariants[variantName] === variant.value;
              const isOutOfStock = variant.quantity === 0;

              return (
                <motion.button
                  key={index}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => !isOutOfStock && handleVariantSelect(variantName, variant.value)}
                  disabled={isOutOfStock}
                  className={`
                    px-4 py-2 rounded-lg border-2 font-medium text-sm transition-all
                    ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                        : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-500'
                    }
                    ${
                      isOutOfStock
                        ? 'opacity-50 cursor-not-allowed line-through'
                        : 'cursor-pointer'
                    }
                  `}
                >
                  {variant.value}
                  {variant.price > 0 && (
                    <span className="ml-1 text-xs">
                      (+${variant.price.toFixed(2)})
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>
          {variantOptions.some((v) => v.quantity === 0) && (
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Out of stock options are disabled
            </p>
          )}
        </div>
      ))}
    </div>
  );
};

export default VariantSelector;

