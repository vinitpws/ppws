import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      disallow: ["/api/", "/admin/", "/commission/", "/employee/", "/customer/", "/premium/", "/claim/"],
      allow: ["/login", "/"],
    },
    sitemap: "http://localhost:3000/sitemap.xml",
  };
}
