import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { readdirSync } from "node:fs";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  base: "/",
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  // Uma página de verdade por simulador: no GitHub Pages, cada endereço precisa existir como arquivo para não dar 404.
  build: {
    rollupOptions: {
      input: [
        path.resolve(__dirname, "index.html"),
        ...readdirSync(path.resolve(__dirname, "simulador"), { recursive: true, encoding: "utf8" })
          .filter((arquivo) => arquivo.endsWith("index.html"))
          .map((arquivo) => path.resolve(__dirname, "simulador", arquivo)),
      ],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
