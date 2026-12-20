// @ts-check
import sitemap from "@astrojs/sitemap";
import starlight from "@astrojs/starlight";
import codecovAstroPlugin from "@codecov/astro-plugin";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import docs from "./src/data/docs.json" with { type: "json" };

// Fully static — a list of links with no server-side logic at all, deployed
// as plain files through GitHub Pages (the `deploy` job in
// .github/workflows/ci.yml), not Cloudflare Workers the way this account's
// other Astro sites are —
// apis.ryankes.eu is a DNS CNAME onto alrayyes.github.io, so GitHub Pages
// is the deliberate target here.
export default defineConfig({
  site: "https://apis.ryankes.eu",
  output: "static",
  // The one stylesheet is about 5 KB, so it is inlined rather than fetched: a
  // linked file blocks first paint for a round trip (Lighthouse's
  // render-blocking insight) and GitHub Pages sets no cache headers to make
  // that round trip cheap on a repeat visit.
  build: { inlineStylesheets: "always" },
  // Starlight switches link prefetching on, which adds an external script to
  // every page: a second request in the critical chain, which Lighthouse's
  // network-dependency-tree insight rejects. Pages are static and small.
  prefetch: false,
  // The default theme's comment colour is 3:1 on its background, which axe
  // rejects; this one clears 4.5:1 for every token.
  markdown: { shikiConfig: { theme: "github-dark-high-contrast" } },
  integrations: [
    // The generated docs at /docs/: one sidebar group per repo, pages pulled by
    // scripts/docs-pull.ts. Starlight is beta, hence the pinned version.
    starlight({
      title: "Docs",
      description: "Documentation for every project in the catalogue.",
      // Expressive Code ships its styles as a separate render-blocking file,
      // which Lighthouse flags; plain Shiki highlighting needs none.
      expressiveCode: false,
      disable404Route: true,
      customCss: ["./src/styles/starlight.css"],
      head: [
        {
          // Fixes two axe findings in Starlight's own markup: a scrollable
          // code block must be reachable by keyboard, and the search button's
          // name must contain the text it shows.
          tag: "script",
          content:
            "document.addEventListener('DOMContentLoaded',()=>{for(const pre of document.querySelectorAll('pre'))pre.tabIndex=0;for(const b of document.querySelectorAll('button[data-open-modal]')){const t=(b.textContent||'').replace(/\\s+/g,' ').trim();if(t)b.setAttribute('aria-label',t)}})",
        },
      ],
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/alrayyes" }],
      sidebar: [
        { label: "All projects", link: "/docs/" },
        ...Object.keys(docs.repos).map((name) => ({
          label: name,
          collapsed: true,
          items: [{ autogenerate: { directory: `docs/${name}` } }],
        })),
      ],
    }),
    // Starlight adds this itself unless it's listed here, and it's listed to
    // leave out /reports/, which only redirects to the front page.
    sitemap({ filter: (page) => page !== "https://apis.ryankes.eu/reports/" }),
    // Bundle size analysis, uploaded to Codecov during the CI build. Last in
    // the list, as the plugin asks. With no CODECOV_TOKEN (a local build, a
    // Dependabot run) it runs dry instead of failing the build.
    codecovAstroPlugin({
      enableBundleAnalysis: true,
      bundleName: "alrayyes.github.io",
      uploadToken: process.env.CODECOV_TOKEN,
      gitService: "github",
      dryRun: !process.env.CODECOV_TOKEN,
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
