import type { NextConfig } from "next";
const host = process.env.APP_URL ? new URL(process.env.APP_URL).host : undefined;
const config: NextConfig = {
  poweredByHeader: false, reactStrictMode: true,
  serverExternalPackages: ["@node-rs/argon2", "playwright-core", "exceljs", "pg", "nodemailer", "qrcode"],
  experimental: { serverActions: { bodySizeLimit: "11mb", ...(host ? { allowedOrigins: [host] } : {}) } },
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" }, { key: "X-Frame-Options", value: "DENY" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" }, ...(process.env.APP_URL?.startsWith("https") ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }] : []),
    ] }];
  },
};
export default config;
