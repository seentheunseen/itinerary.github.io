import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/globals.css";
import { Providers } from "@/components/providers";
import { LandingApp } from "./landing-app";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Providers>
      <LandingApp />
    </Providers>
  </StrictMode>,
);
