import { useEffect, useState, useRef } from 'react';

/**
 * Hook to create parallax scrolling effects
 * @param {Object} options - Parallax options
 * @param {number} options.speed - Parallax speed multiplier (default: 0.5)
 * @param {string} options.direction - 'up' or 'down' (default: 'up')
 * @returns {Object} { ref, offset }
 */
export const useParallax = (options = {}) => {
  const { speed = 0.5, direction = 'up' } = options;
  const [offset, setOffset] = useState(0);
  const ref = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      if (!ref.current) return;

      const rect = ref.current.getBoundingClientRect();
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const elementTop = rect.top + scrollTop;
      const windowHeight = window.innerHeight;
      const elementHeight = rect.height;

      // Calculate parallax offset
      const scrolled = scrollTop + windowHeight;
      const elementCenter = elementTop + elementHeight / 2;
      const distance = scrolled - elementCenter;
      const parallaxOffset = distance * speed * (direction === 'up' ? -1 : 1);

      setOffset(parallaxOffset);
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll(); // Initial calculation

    return () => window.removeEventListener('scroll', handleScroll);
  }, [speed, direction]);

  return { ref, offset };
};

export default useParallax;

