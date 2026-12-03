/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.env.VERCEL ? undefined : 'export',
  env: {
    NEXT_PUBLIC_APK_DOWNLOAD_URL: process.env.VERCEL
      ? "https://github.com/Amit0730/expensy/releases/download/v1.2.9/Expensy_v1.2.9.apk"
      : "/Expensy_v1.2.9.apk",
  },
  productionBrowserSourceMaps: false,
  images: {
    unoptimized: true,
  },
  reactStrictMode: false
};

module.exports = nextConfig;
