import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/admin",
        "/manage",
        "/account",
        "/password",
        "/subscription",
        "/notifications",
        "/refer",
        "/analytics",
        "/readiness",
        "/revision",
        "/bookmarks",
        "/chat",
        "/quiz",
        "/login",
        "/register",
        "/reset-password",
        "/verify-signup",
      ],
    },
    sitemap: "https://medq.site/sitemap.xml",
  };
}
