import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/globals.css";
import { TokenPreview } from "@/components/token-preview";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <TokenPreview title="Where to next?" note="Landing page · scaffold preview (step 0)" />
  </StrictMode>,
);
