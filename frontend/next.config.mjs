/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allows opening the Next dev server from your LAN IP during development.
  allowedDevOrigins: [
    'localhost',
    '127.0.0.1',
    '192.168.1.23',
  ],
}

export default nextConfig
