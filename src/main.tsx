import { MotionConfig } from "framer-motion";
import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource/cinzel/400.css";
import "@fontsource/cinzel/600.css";
import "@fontsource/cinzel/700.css";
import "@fontsource/texturina/400.css";
import "@fontsource/texturina/600.css";
import "@fontsource/texturina/700.css";
import "@fontsource/crimson-pro/400.css";
import "@fontsource/crimson-pro/600.css";
import "@fontsource/crimson-pro/700.css";
import "./index.css";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { initObservability, ObservabilityErrorBoundary } from "./observability";

initObservability();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ObservabilityErrorBoundary
      fallback={
        <div className="flex min-h-screen items-center justify-center p-6 text-center">
          <div className="rpg-card max-w-md p-6">
            <h1 className="font-display text-xl font-bold" style={{ color: "var(--accent)" }}>
              Fichas Asas de Anjo
            </h1>
            <p className="mt-2 text-sm" style={{ color: "var(--text-secondary)" }}>
              Ocorreu um erro inesperado na interface. Recarregue o aplicativo para continuar.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rpg-btn-primary mt-4 text-xs"
            >
              Recarregar
            </button>
          </div>
        </div>
      }
    >
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </ThemeProvider>
      </MotionConfig>
    </ObservabilityErrorBoundary>
  </React.StrictMode>,
);
