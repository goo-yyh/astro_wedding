import { defineConfig } from "astro/config";
import preact from "@astrojs/preact";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://www.weddingsavior.com",
  output: "static",
  integrations: [preact()],
  devToolbar: { enabled: false },
  vite: { plugins: [tailwindcss()] },
});
