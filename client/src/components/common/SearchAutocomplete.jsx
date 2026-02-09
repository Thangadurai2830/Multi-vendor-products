import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { HiSearch, HiX, HiCube, HiTag, HiOfficeBuilding } from 'react-icons/hi';
import searchService from '../../services/searchService';
import Input from './Input';

const SearchAutocomplete = ({ value, onChange, onSelect, placeholder = 'Search products...' }) => {
  const navigate = useNavigate();
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchTimeoutRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (!value || value.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    searchTimeoutRef.current = setTimeout(async () => {
      setIsLoading(true);
      try {
        const response = await searchService.getAutocomplete(value, 8);
        setSuggestions(response.data.suggestions || []);
        setShowSuggestions(true);
      } catch (error) {
        console.error('Search error:', error);
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [value]);

  const handleSelect = (suggestion) => {
    if (onSelect) {
      onSelect(suggestion.data);
    }
    setShowSuggestions(false);
    
    // Navigate based on suggestion type
    if (suggestion.type === 'product') {
      navigate(`/products/${suggestion.data.id}`);
    } else if (suggestion.type === 'category') {
      navigate(`/products?category=${suggestion.data.id}`);
    } else if (suggestion.type === 'vendor') {
      navigate(`/vendors/${suggestion.data.id}`);
    }
  };

  const handleViewAll = (e) => {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(value)}`);
    setShowSuggestions(false);
  };

  const getIcon = (type) => {
    switch (type) {
      case 'product':
        return <HiCube size={16} className="text-blue-500" />;
      case 'category':
        return <HiTag size={16} className="text-green-500" />;
      case 'vendor':
        return <HiOfficeBuilding size={16} className="text-purple-500" />;
      default:
        return <HiSearch size={16} />;
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <Input
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setShowSuggestions(true);
        }}
        onFocus={() => value && value.length >= 2 && setShowSuggestions(true)}
        icon={<HiSearch />}
      />

      <AnimatePresence>
        {showSuggestions && suggestions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute z-50 w-full mt-2 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 max-h-96 overflow-y-auto"
          >
            {isLoading ? (
              <div className="p-4 text-center text-gray-500 dark:text-gray-400">
                Searching...
              </div>
            ) : suggestions.length > 0 ? (
              <>
                {suggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => handleSelect(suggestion)}
                    className="w-full flex items-center space-x-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors border-b border-gray-100 dark:border-gray-700 last:border-b-0 text-left"
                  >
                    <div className="flex-shrink-0">
                      {suggestion.data?.image ? (
                        <img
                          src={suggestion.data.image}
                          alt={suggestion.text}
                          className="w-10 h-10 object-cover rounded"
                        />
                      ) : (
                        <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded flex items-center justify-center">
                          {getIcon(suggestion.type)}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        {getIcon(suggestion.type)}
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                          {suggestion.text}
                        </p>
                      </div>
                      {suggestion.data?.price && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                          ${suggestion.data.price.toFixed(2)}
                        </p>
                      )}
                      <p className="text-xs text-gray-400 dark:text-gray-500 capitalize mt-0.5">
                        {suggestion.type}
                      </p>
                    </div>
                  </button>
                ))}
                <button
                  onClick={handleViewAll}
                  className="w-full p-3 text-center text-sm font-medium text-blue-600 dark:text-blue-400 hover:bg-gray-50 dark:hover:bg-gray-700 border-t border-gray-200 dark:border-gray-700"
                >
                  View all results for "{value}"
                </button>
              </>
            ) : value.length >= 2 ? (
              <div className="p-4 text-center text-gray-500 dark:text-gray-400">
                No suggestions found
              </div>
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SearchAutocomplete;

