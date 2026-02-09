import api from './api';

const searchService = {
  // Full-text search
  search: async (query, params = {}) => {
    const response = await api.get('/search', {
      params: {
        q: query,
        ...params,
      },
    });
    return response.data;
  },

  // Autocomplete suggestions
  getAutocomplete: async (query, limit = 10) => {
    const response = await api.get('/search/autocomplete', {
      params: {
        q: query,
        limit,
      },
    });
    return response.data;
  },

  // Get popular searches
  getPopularSearches: async () => {
    const response = await api.get('/search/popular');
    return response.data;
  },

  // Track search analytics
  trackSearch: async (query, resultsCount, filters = {}) => {
    const response = await api.post('/search/analytics', {
      query,
      resultsCount,
      filters,
    });
    return response.data;
  },
};

export default searchService;

