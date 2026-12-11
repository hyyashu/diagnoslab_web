// @ts-check
import { defineConfig } from "astro/config";
import preact from "@astrojs/preact";
import tailwindcss from "@tailwindcss/vite";
import markdownPages from "./integrations/markdownPages";

/* Static site: `astro build` writes plain HTML/JS/CSS to out/, which
   deploy.sh uploads to the LiteSpeed host on Hostinger. No server runs in
   production, so redirects and caching live in public/.htaccess. */
export default defineConfig({
  site: "https://diagnoslab.in",
  /* /contact-us/index.html, linked as /contact-us/: the trailing-slash URLs
     Google has indexed, and the old Next.js site used. */
  trailingSlash: "always",
  /* The site's one stylesheet (about 12 KB compressed) goes inside each
     page instead of a separate file, so the first paint doesn't wait for
     a second request (PageSpeed: ~330 ms on slow 4G). */
  build: { format: "directory", inlineStylesheets: "always" },
  outDir: "out",
  integrations: [preact({ compat: true }), markdownPages()],
  vite: { plugins: [tailwindcss()] },
  server: { host: true },
});
