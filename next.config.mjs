/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  allowedDevOrigins: ["192.168.29.110", "127.0.0.1"],
  async rewrites() {
    return {
      beforeFiles: process.env.PRINCORR_STORAGE_BACKEND === "cloud" ? [{
        source: "/princorr/:id((?:small)?[0-9]+).webp",
        destination: "/api/art/:id",
      }] : [],
    };
  },
}
export default nextConfig
