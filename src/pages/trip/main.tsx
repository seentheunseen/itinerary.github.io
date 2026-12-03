import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/globals.css";
import { Providers } from "@/components/providers";
import { TripApp } from "./trip-app";

const id = new URLSearchParams(location.search).get("id");
// Same behaviour as before: no ?id= goes back to the trip list.
if (!id) location.replace("../");
else
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <Providers>
        <TripApp id={id} />
      </Providers>
    </StrictMode>,
  );
