import type { NextConfig } from "next";

const rawBackendUrl = (
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://test.primewealthcare.in/v1"
).replace(/\/$/, "");

const backendApiUrl = /^https?:\/\//i.test(rawBackendUrl)
  ? rawBackendUrl
  : "https://test.primewealthcare.in/v1";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: ["192.168.1.100", "192.168.*.*", "127.0.0.1"],
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${backendApiUrl}/:path*`,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "test.primewealthcare.in",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "testing.primewealthcare.in",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "5001",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "*.s3.ap-south-1.amazonaws.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
