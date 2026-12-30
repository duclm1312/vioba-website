import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export',
  generateBuildId: async () => 'vioba-build',
  images: {
    unoptimized: true,
  },
  trailingSlash: false,
};

export default nextConfig;
