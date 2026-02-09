import { useState } from 'react';
import { useMotionValue, useSpring, useTransform } from 'framer-motion';

/**
 * Hook to create smooth hover animations with spring physics
 * @param {Object} options - Animation options
 * @param {number} options.scale - Scale value on hover (default: 1.05)
 * @param {number} options.rotation - Rotation value on hover (default: 0)
 * @param {number} options.stiffness - Spring stiffness (default: 300)
 * @param {number} options.damping - Spring damping (default: 20)
 * @returns {Object} { isHovered, handleMouseEnter, handleMouseLeave, motionValues }
 */
export const useHoverAnimation = (options = {}) => {
  const {
    scale = 1.05,
    rotation = 0,
    stiffness = 300,
    damping = 20,
  } = options;

  const [isHovered, setIsHovered] = useState(false);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [rotation, -rotation]), {
    stiffness,
    damping,
  });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-rotation, rotation]), {
    stiffness,
    damping,
  });

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    x.set(0);
    y.set(0);
  };

  const handleMouseMove = (event) => {
    if (!event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    x.set((event.clientX - centerX) / (rect.width / 2));
    y.set((event.clientY - centerY) / (rect.height / 2));
  };

  return {
    isHovered,
    handleMouseEnter,
    handleMouseLeave,
    handleMouseMove,
    motionValues: {
      scale: isHovered ? scale : 1,
      rotateX,
      rotateY,
    },
  };
};

export default useHoverAnimation;

