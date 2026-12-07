import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { App, AppProvider } from "./app";
import { MobileNav } from "./components/mobile-nav";

const root = createRoot(document.getElementById("root")!);
root.render(
  <StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </StrictMode>,
);
