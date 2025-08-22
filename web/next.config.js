/** @type {import('next').NextConfig} */
const nextConfig = {
  // Dev proxy: Next → Fastify API
  async rewrites() {
    return [{ source: "/api/:path*", destination: "http://localhost:8787/:path*" }];
  },
  // You can add allowedDevOrigins later if you open via a non-localhost origin.
  // allowedDevOrigins: ['http://localhost:3001'],
};
module.exports = nextConfig;
