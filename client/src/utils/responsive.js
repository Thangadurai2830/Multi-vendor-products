// Responsive breakpoint utilities
export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
};

// Touch-friendly sizes
export const touchTargets = {
  min: '44px', // Minimum touch target size (iOS/Android guidelines)
  comfortable: '48px',
  large: '56px',
};

// Responsive spacing scale
export const spacing = {
  mobile: {
    xs: '0.5rem', // 8px
    sm: '0.75rem', // 12px
    md: '1rem', // 16px
    lg: '1.5rem', // 24px
    xl: '2rem', // 32px
  },
  desktop: {
    xs: '0.75rem', // 12px
    sm: '1rem', // 16px
    md: '1.5rem', // 24px
    lg: '2rem', // 32px
    xl: '3rem', // 48px
  },
};

// Grid columns for different breakpoints
export const gridColumns = {
  mobile: 1,
  tablet: 2,
  desktop: 3,
  wide: 4,
};

// Check if device is touch-enabled
export const isTouchDevice = () => {
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    navigator.msMaxTouchPoints > 0
  );
};

// Get current breakpoint
export const getCurrentBreakpoint = () => {
  const width = window.innerWidth;
  if (width >= 1536) return '2xl';
  if (width >= 1280) return 'xl';
  if (width >= 1024) return 'lg';
  if (width >= 768) return 'md';
  if (width >= 640) return 'sm';
  return 'xs';
};

// Check if mobile
export const isMobile = () => {
  return window.innerWidth < 768;
};

// Check if tablet
export const isTablet = () => {
  return window.innerWidth >= 768 && window.innerWidth < 1024;
};

// Check if desktop
export const isDesktop = () => {
  return window.innerWidth >= 1024;
};

