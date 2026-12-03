import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

// Relative base: the site is served from /itinerary.github.io/ on GitHub Pages,
// and a relative base also works locally and on any other host.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build: {
    rollupOptions: {
      // Two pages, same URLs as before: / (landing) and /app/?id=… (trip)
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        app: fileURLToPath(new URL("./app/index.html", import.meta.url)),
      },
      output: {
        // Firebase and React change rarely: separate files stay cached
        // between deploys.
        codeSplitting: {
          groups: [
            { name: "firebase", test: /node_modules[\/]@?firebase/ },
            { name: "react", test: /node_modules[\/](react|react-dom|scheduler)[\/]/ },
          ],
        },
      },
    },
  },
});
