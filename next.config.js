/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: ['localhost'],
    unoptimized: true,
  },
  env: {
    DB_HOST: process.env.DB_HOST || 'localhost',
    DB_USER: process.env.DB_USER || 'root',
    DB_PASSWORD: process.env.DB_PASSWORD || '',
    DB_NAME: process.env.DB_NAME || 'ragnarok',
    JWT_SECRET: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
    API_URL: process.env.API_URL || 'http://localhost:3000/api',
  },
}

module.exports = nextConfig

