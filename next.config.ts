import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Local network host observed in the development server's blocked-origin log.
  allowedDevOrigins: ['192.168.187.1'],
};

export default nextConfig;
