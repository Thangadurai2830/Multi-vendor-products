import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import store from "./store/store";
import "./index.css";
import App from "./App.jsx";
import ErrorBoundary from "./components/common/ErrorBoundary";
import SEOProvider from "./components/seo/SEOProvider";
import * as serviceWorker from "./utils/serviceWorker";
// Initialize Sentry (optional - will gracefully fail if package not installed)
import("./utils/sentry").catch(() => {
  // Sentry not available - continue without it
});

const rootEl = document.getElementById("root");
if (!rootEl) {
  document.body.innerHTML =
    '<div style="padding:2rem;font-family:sans-serif;text-align:center;">Root element #root not found.</div>';
} else {
  try {
    createRoot(rootEl).render(
      <StrictMode>
        <ErrorBoundary>
          <SEOProvider>
            <Provider store={store}>
              <BrowserRouter>
                <App />
              </BrowserRouter>
            </Provider>
          </SEOProvider>
        </ErrorBoundary>
      </StrictMode>,
    );
  } catch (err) {
    rootEl.innerHTML = `<div style="padding:2rem;font-family:sans-serif;max-width:600px;margin:0 auto;"><h1 style="color:#b91c1c;">Failed to start app</h1><pre style="background:#fef2f2;padding:1rem;overflow:auto;font-size:12px;">${String(err?.stack || err)}</pre></div>`;
  }
}

// Register service worker (Vite uses import.meta.env)
if (import.meta.env.PROD) {
  serviceWorker.register({
    onSuccess: () => {
      console.log("Service Worker registered successfully");
    },
    onUpdate: (registration) => {
      console.log("Service Worker updated");
    },
  });
} else {
  serviceWorker.unregister();
}
