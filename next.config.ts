import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true
});

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        // Apply these headers to all routes in your application.
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' }, // Prevents clickjacking
          { key: 'X-Content-Type-Options', value: 'nosniff' }, // Prevents MIME sniffing
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }, // Enforces HTTPS
          { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' blob: data: https://*; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://* wss://* stun:*; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';" }
        ],
      },
    ];
  },
  turbopack: {}, // Silence Turbopack warning caused by next-pwa webpack plugin
};

export default withPWA(nextConfig);
