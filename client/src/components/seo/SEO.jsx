// Import Helmet with fallback for missing package
import { useState, useEffect } from "react";

// Fallback component if react-helmet-async not available
const FallbackHelmet = ({ children }) => {
  // This component will be used if react-helmet-async is not available
  // It will render nothing but children can still update document manually
  return null;
};

/**
 * SEO Component
 *
 * Handles meta tags, Open Graph, Twitter Cards, and structured data
 */
const SEO = ({
  title,
  description,
  keywords,
  image,
  url,
  type = "website",
  siteName = "Multi-Vendor Product Catalog",
  structuredData,
  noindex = false,
  nofollow = false,
}) => {
  const [Helmet, setHelmet] = useState(() => FallbackHelmet);
  const fullTitle = title ? `${title} | ${siteName}` : siteName;
  const defaultImage = image || "/og-image.jpg";
  const canonicalUrl = url || window.location.href;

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
        if (module && module.Helmet) {
          setHelmet(() => module.Helmet);
        } else {
          setHelmet(() => FallbackHelmet);
        }
      } catch (error) {
        // Package not installed - use fallback
        setHelmet(() => FallbackHelmet);
      }
    };

    loadHelmet();
  }, []);

  // If Helmet is not available, update meta tags manually
  useEffect(() => {
    if (Helmet === FallbackHelmet) {
      // Update document title
      document.title = fullTitle;

      // Update or create meta description
      let metaDesc = document.querySelector('meta[name="description"]');
      if (!metaDesc) {
        metaDesc = document.createElement("meta");
        metaDesc.name = "description";
        document.head.appendChild(metaDesc);
      }
      metaDesc.content = description || "";

      // Update canonical URL
      let canonical = document.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement("link");
        canonical.rel = "canonical";
        document.head.appendChild(canonical);
      }
      canonical.href = canonicalUrl;

      // Update Open Graph tags
      const ogTags = [
        { property: "og:type", content: type },
        { property: "og:title", content: fullTitle },
        { property: "og:description", content: description || "" },
        { property: "og:image", content: defaultImage },
        { property: "og:url", content: canonicalUrl },
        { property: "og:site_name", content: siteName },
      ];

      ogTags.forEach(({ property, content }) => {
        let tag = document.querySelector(`meta[property="${property}"]`);
        if (!tag) {
          tag = document.createElement("meta");
          tag.setAttribute("property", property);
          document.head.appendChild(tag);
        }
        tag.content = content;
      });
    }
  }, [
    Helmet,
    fullTitle,
    description,
    canonicalUrl,
    defaultImage,
    type,
    siteName,
  ]);

  return (
    <Helmet>
      {/* Basic Meta Tags */}
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {keywords && <meta name="keywords" content={keywords} />}
      <link rel="canonical" href={canonicalUrl} />

      {/* Robots */}
      {noindex && <meta name="robots" content="noindex" />}
      {nofollow && <meta name="robots" content="nofollow" />}
      {!noindex && !nofollow && <meta name="robots" content="index, follow" />}

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={defaultImage} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:site_name" content={siteName} />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={defaultImage} />

      {/* Additional Meta Tags */}
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <meta httpEquiv="Content-Type" content="text/html; charset=utf-8" />
      <meta name="language" content="English" />
      <meta name="author" content={siteName} />

      {/* Structured Data (JSON-LD) */}
      {structuredData && (
        <>
          {Array.isArray(structuredData) ? (
            structuredData.map((data, index) => (
              <script key={index} type="application/ld+json">
                {JSON.stringify(data)}
              </script>
            ))
          ) : (
            <script type="application/ld+json">
              {JSON.stringify(structuredData)}
            </script>
          )}
        </>
      )}
    </Helmet>
  );
};

export default SEO;
