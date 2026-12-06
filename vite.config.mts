import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_SUPABASE_");
  const url = env.VITE_SUPABASE_URL?.trim();
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (url || key) {
    if (!key?.startsWith("sb_publishable_"))
      throw Error(
        "Set VITE_SUPABASE_PUBLISHABLE_KEY to the project's public sb_publishable_ key.",
      );
    const origin = URL.canParse(url ?? "") ? new URL(url!) : null;
    if (
      !origin ||
      origin.username ||
      origin.password ||
      origin.protocol !== "https:"
    )
      throw Error("Set VITE_SUPABASE_URL to the project's HTTPS URL.");
  }
  return {
    plugins: [react(), tailwindcss()],
    base: "./",
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    server: { host: "127.0.0.1", port: 8766, strictPort: true },
    build: { outDir: "dist" },
  };
});
