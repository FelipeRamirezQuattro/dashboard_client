import { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import { Toaster } from "@odessa-separator/ui";
import App from "./App";
import "./index.css";

// Optional: Enable accessibility testing in development
// Uncomment the lines below to enable automatic accessibility auditing
/*
import { enableConsoleAccessibilityTesting, auditOnPageLoad } from "./utils/axe-testing";

if (import.meta.env.DEV) {
  // Method 1: Enable console testing (run runA11yAudit() in console)
  enableConsoleAccessibilityTesting();
  
  // Method 2: Run audit automatically on page load (optional)
  // auditOnPageLoad(1000);
}
*/

// Demo routes: registered only with the flag on, outside AuthProvider and ProtectedRoute.
// The dynamic import keeps all demo code and data out of builds made with the flag off.
const DemoApp =
  import.meta.env.VITE_ENABLE_DEMO === "true" ? lazy(() => import("./demo/DemoApp")) : null;
const isDemoPath = /^\/demo(\/|$)/.test(window.location.pathname);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <>
    {DemoApp && isDemoPath ? (
      <Suspense fallback={null}>
        <DemoApp />
      </Suspense>
    ) : (
      <App />
    )}
    <Toaster className="z-[60]" />
  </>,
);
