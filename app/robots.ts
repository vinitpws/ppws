import { MetadataRoute } from "next";
import { APP_ENV } from "@/lib/config/env";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = APP_ENV.frontendUrl.replace(/\/$/, "");

  return {
    rules: {
      userAgent: "*",
      disallow: [
        "/api/",
        "/admin/",
        "/commission/",
        "/employee/",
        "/customer/",
        "/premium/",
        "/claim/",
      ],
      allow: ["/login", "/forgot-password", "/reset-password", "/"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
