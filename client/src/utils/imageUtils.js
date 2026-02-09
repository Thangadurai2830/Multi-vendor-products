/**
 * Image Utility Functions
 * 
 * Functions for optimizing and processing images
 */

/**
 * Convert image URL to WebP format
 * @param {string} url - Original image URL
 * @returns {string} - WebP URL
 */
export const getWebPUrl = (url) => {
  if (!url) return url;
  
  // Cloudinary
  if (url.includes('cloudinary.com')) {
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}f_webp,q_auto`;
  }
  
  // Replace extension
  if (url.match(/\.(jpg|jpeg|png)$/i)) {
    return url.replace(/\.(jpg|jpeg|png)$/i, '.webp');
  }
  
  return url;
};

/**
 * Generate responsive srcset for Cloudinary images
 * @param {string} url - Image URL
 * @param {number[]} widths - Array of widths
 * @returns {string} - srcset string
 */
export const generateSrcSet = (url, widths = [320, 640, 768, 1024, 1280, 1920]) => {
  if (!url) return '';
  
  if (url.includes('cloudinary.com')) {
    return widths
      .map((w) => {
        const separator = url.includes('?') ? '&' : '?';
        return `${url}${separator}w_${w},f_webp,q_auto ${w}w`;
      })
      .join(', ');
  }
  
  return '';
};

/**
 * Get optimized image URL with transformations
 * @param {string} url - Original image URL
 * @param {object} options - Transformation options
 * @returns {string} - Optimized URL
 */
export const getOptimizedImageUrl = (url, options = {}) => {
  if (!url) return url;
  
  const {
    width,
    height,
    quality = 'auto',
    format = 'webp',
    crop = 'fill',
  } = options;
  
  if (url.includes('cloudinary.com')) {
    const params = [];
    if (width) params.push(`w_${width}`);
    if (height) params.push(`h_${height}`);
    if (crop) params.push(`c_${crop}`);
    params.push(`f_${format}`);
    params.push(`q_${quality}`);
    
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}${params.join(',')}`;
  }
  
  return url;
};

/**
 * Generate placeholder image data URL
 * @param {number} width - Width
 * @param {number} height - Height
 * @param {string} color - Background color
 * @returns {string} - Data URL
 */
export const generatePlaceholder = (width = 200, height = 200, color = '#e5e7eb') => {
  const svg = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="${color}"/>
    </svg>
  `;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
};

/**
 * Check if browser supports WebP
 * @returns {Promise<boolean>}
 */
export const supportsWebP = () => {
  return new Promise((resolve) => {
    const webP = new Image();
    webP.onload = webP.onerror = () => {
      resolve(webP.height === 2);
    };
    webP.src = 'data:image/webp;base64,UklGRjoAAABXRUJQVlA4IC4AAACyAgCdASoCAAIALmk0mk0iIiIiIgBoSygABc6WWgAA/veff/0PP8bA//LwYAAA';
  });
};

