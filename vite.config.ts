import { defineConfig } from "vite";
import preact from "@preact/preset-vite";
import {
  INTERFACE_THEME_KEY, SYNTAX_THEME_KEY, SYNTAX_THEME_MODES, SYSTEM_THEME_QUERY,
  legacyInterfaceTheme, storedInterfaceTheme,
} from "./src/data/themes";
import { getRouteSeo } from "./src/data/route-seo";
import { renderSeoHead } from "./src/utils/seo";

export default defineConfig({
  plugins: [
    preact(),
    {
      name: "tryjs-seo",
      transformIndexHtml(html) {
        const interfaceKey = JSON.stringify(INTERFACE_THEME_KEY);
        const themeBootstrap = `<script>(() => {
          let saved;
          try {
            saved = localStorage.getItem(${interfaceKey});
            const syntax = localStorage.getItem(${JSON.stringify(SYNTAX_THEME_KEY)});
            const migrated = (${legacyInterfaceTheme.toString()})(saved, syntax, ${JSON.stringify(SYNTAX_THEME_MODES)});
            if (migrated) {
              saved = migrated;
              localStorage.setItem(${interfaceKey}, JSON.stringify(migrated));
            }
          } catch {}
          const preference = (${storedInterfaceTheme.toString()})(saved);
          document.documentElement.dataset.theme = preference === "system"
            ? (matchMedia(${JSON.stringify(SYSTEM_THEME_QUERY)}).matches ? "dark" : "light")
            : preference;
        })();</script>`;
        return html
          .replace("<!-- theme:bootstrap -->", () => themeBootstrap)
          .replace(
            /<!-- seo:start -->[\s\S]*?<!-- seo:end -->/,
            () =>
              `<!-- seo:start -->\n${renderSeoHead(getRouteSeo("/"))}\n<!-- seo:end -->`,
          );
      },
    },
  ],
  build: {
    manifest: true,
    target: "es2020",
    outDir: "dist",
  },
});
