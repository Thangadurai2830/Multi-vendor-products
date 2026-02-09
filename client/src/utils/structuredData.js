/**
 * Structured Data (JSON-LD) Generators
 * 
 * Functions to generate JSON-LD structured data for SEO
 */

/**
 * Generate structured data for a product
 */
export const generateProductStructuredData = (product, vendor, reviews = []) => {
  const averageRating = product.rating?.averageRating || product.averageRating || 0;
  const reviewCount = product.rating?.reviewCount || product.reviewCount || 0;

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.images || [],
    sku: product.sku,
    brand: {
      '@type': 'Brand',
      name: vendor?.businessName || 'Vendor',
    },
    offers: {
      '@type': 'Offer',
      url: `${window.location.origin}/products/${product._id}`,
      priceCurrency: 'USD',
      price: product.price,
      availability: product.quantity > 0
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      priceValidUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    },
    aggregateRating: reviewCount > 0 ? {
      '@type': 'AggregateRating',
      ratingValue: averageRating,
      reviewCount: reviewCount,
      bestRating: 5,
      worstRating: 1,
    } : undefined,
    review: reviews.slice(0, 5).map((review) => ({
      '@type': 'Review',
      author: {
        '@type': 'Person',
        name: review.userId?.name || 'Anonymous',
      },
      datePublished: review.createdAt,
      reviewBody: review.comment,
      reviewRating: {
        '@type': 'Rating',
        ratingValue: review.rating,
        bestRating: 5,
        worstRating: 1,
      },
    })),
  };
};

/**
 * Generate structured data for a vendor/organization
 */
export const generateVendorStructuredData = (vendor, user) => {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: vendor.businessName,
    description: vendor.businessDescription,
    url: `${window.location.origin}/vendors/${vendor._id}`,
    logo: vendor.logo,
    image: vendor.banner || vendor.logo,
    address: {
      '@type': 'PostalAddress',
      streetAddress: vendor.address,
      addressLocality: vendor.city,
      addressRegion: vendor.state,
      postalCode: vendor.postalCode,
      addressCountry: vendor.country,
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: vendor.phone,
      email: vendor.businessEmail,
      contactType: 'Customer Service',
    },
    aggregateRating: vendor.rating ? {
      '@type': 'AggregateRating',
      ratingValue: vendor.rating,
      reviewCount: vendor.totalSales || 0,
    } : undefined,
  };
};

/**
 * Generate structured data for breadcrumbs
 */
export const generateBreadcrumbStructuredData = (items) => {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
};

/**
 * Generate structured data for a website
 */
export const generateWebsiteStructuredData = (siteName, siteUrl, description) => {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteName,
    url: siteUrl,
    description: description,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteUrl}/search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
};

/**
 * Generate structured data for organization
 */
export const generateOrganizationStructuredData = (organization) => {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: organization.name,
    url: organization.url,
    logo: organization.logo,
    sameAs: organization.socialLinks || [],
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: organization.phone,
      email: organization.email,
      contactType: 'Customer Service',
    },
  };
};

/**
 * Generate structured data for FAQ
 */
export const generateFAQStructuredData = (faqs) => {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
};

/**
 * Generate structured data for a review
 */
export const generateReviewStructuredData = (review, product) => {
  return {
    '@context': 'https://schema.org',
    '@type': 'Review',
    itemReviewed: {
      '@type': 'Product',
      name: product.name,
      image: product.images?.[0],
    },
    author: {
      '@type': 'Person',
      name: review.userId?.name || 'Anonymous',
    },
    datePublished: review.createdAt,
    reviewBody: review.comment,
    reviewRating: {
      '@type': 'Rating',
      ratingValue: review.rating,
      bestRating: 5,
      worstRating: 1,
    },
  };
};

