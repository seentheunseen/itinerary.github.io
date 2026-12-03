import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/globals.css";
import { Providers } from "@/components/providers";
import { TokenPreview } from "@/components/token-preview";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Providers>
      <TokenPreview title="Where to next?" note="Landing page · rebuilt in step 4" />
    </Providers>
  </StrictMode>,
);
