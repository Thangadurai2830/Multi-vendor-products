// Initialize Sentry for error tracking (optional - only if package is installed)
// This file will gracefully handle missing @sentry/react package

let Sentry = null;

// Initialize Sentry asynchronously to avoid blocking app startup
(async () => {
  try {
    // Only try to load if DSN is configured
    if (import.meta.env.VITE_SENTRY_DSN) {
      const sentryModule = await import('@sentry/react');
      Sentry = sentryModule.default || sentryModule;
      
      if (Sentry && typeof Sentry.init === 'function') {
        Sentry.init({
          dsn: import.meta.env.VITE_SENTRY_DSN,
          environment: import.meta.env.MODE,
          tracesSampleRate: import.meta.env.MODE === 'production' ? 0.1 : 1.0,
          integrations: [
            new Sentry.BrowserTracing(),
            new Sentry.Replay(),
          ],
          replaysSessionSampleRate: 0.1,
          replaysOnErrorSampleRate: 1.0,
        });
      }
    }
  } catch (error) {
    // Sentry package not installed or failed to load - that's okay, it's optional
    // Don't log error to avoid console noise
  }
})();

export default Sentry;
