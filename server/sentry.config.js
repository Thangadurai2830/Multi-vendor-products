const Sentry = require('@sentry/node');
const { Integrations } = require('@sentry/node');

// Initialize Sentry
function initSentry(app) {
  if (process.env.SENTRY_DSN) {
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.NODE_ENV || 'development',
      tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
      integrations: [
        new Integrations.Http({ tracing: true }),
        new Integrations.Express({ app }),
      ],
    });
  }
}

module.exports = { Sentry, initSentry };
