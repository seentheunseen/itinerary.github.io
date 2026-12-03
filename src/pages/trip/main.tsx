import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/globals.css";
import { TokenPreview } from "@/components/token-preview";

const id = new URLSearchParams(location.search).get("id");
// Same behaviour as before: no ?id= goes back to the trip list.
if (!id) location.href = "../";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <TokenPreview title="Trip" note={`Trip page for “${id ?? ""}” · scaffold preview (step 0)`} />
  </StrictMode>,
);
