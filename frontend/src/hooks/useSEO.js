import { useEffect } from "react";

/**
 * Lightweight SEO hook for a SPA — updates <title>, meta description/keywords,
 * canonical link, and Open Graph / Twitter cards on route change.
 *
 * Usage:
 *   useSEO({
 *     title: "CAAMP — Sports team OS",
 *     description: "...",
 *     keywords: "sports team app, coach app, ...",
 *     path: "/features",
 *   });
 */
export default function useSEO({
  title,
  description,
  keywords,
  path = "",
  ogImage,
  jsonLd,
}) {
  useEffect(() => {
    if (title) document.title = title;
    const baseUrl = (typeof window !== "undefined" && window.location.origin) || "";

    const upsertMeta = (attr, name, content) => {
      if (!content) return;
      let el = document.head.querySelector(`meta[${attr}='${name}']`);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, name);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };

    const upsertLink = (rel, href) => {
      if (!href) return;
      let el = document.head.querySelector(`link[rel='${rel}']`);
      if (!el) {
        el = document.createElement("link");
        el.setAttribute("rel", rel);
        document.head.appendChild(el);
      }
      el.setAttribute("href", href);
    };

    upsertMeta("name", "description", description);
    upsertMeta("name", "keywords", keywords);
    upsertMeta("property", "og:title", title);
    upsertMeta("property", "og:description", description);
    upsertMeta("property", "og:type", "website");
    upsertMeta("property", "og:url", `${baseUrl}${path}`);
    upsertMeta("property", "og:image", ogImage || `${baseUrl}/og-cover.jpg`);
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", title);
    upsertMeta("name", "twitter:description", description);
    upsertMeta("name", "twitter:image", ogImage || `${baseUrl}/og-cover.jpg`);
    upsertLink("canonical", `${baseUrl}${path}`);

    // JSON-LD structured data — safe to overwrite the single script per page
    if (jsonLd) {
      let script = document.getElementById("app-jsonld");
      if (!script) {
        script = document.createElement("script");
        script.id = "app-jsonld";
        script.type = "application/ld+json";
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(jsonLd);
    }
  }, [title, description, keywords, path, ogImage, jsonLd]);
}
