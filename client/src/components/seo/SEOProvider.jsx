/**
 * SEO Provider
 *
 * Wraps the app with HelmetProvider for SEO meta tags
 * Gracefully handles missing react-helmet-async package
 */

import { useState, useEffect } from "react";

const SEOProvider = ({ children }) => {
  const [HelmetProvider, setHelmetProvider] = useState(
    () =>
      ({ children }) =>
        children,
  );

  useEffect(() => {
    // Try to load react-helmet-async dynamically
    // Using Function constructor to prevent Vite from analyzing the import
    const loadHelmet = async () => {
      try {
        // Create a dynamic import function that Vite won't analyze
        const dynamicImport = new Function(
          "specifier",
          "return import(specifier)",
        );
        const module = await dynamicImport("react-helmet-async");
        if (module && module.HelmetProvider) {
          setHelmetProvider(() => module.HelmetProvider);
        }
      } catch (error) {
        // Package not installed - use fallback (already set as default)
        // Silently continue without HelmetProvider
      }
    };

    loadHelmet();
  }, []);

  // Use HelmetProvider if available, otherwise just return children
  return <HelmetProvider>{children}</HelmetProvider>;
};

export default SEOProvider;
