/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    instrumentationHook: true,
  },
  images: {
    domains: [],
    formats: ['image/webp'],
  },
}

module.exports = nextConfig
