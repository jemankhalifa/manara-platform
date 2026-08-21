import path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256],
    localPatterns: [
      { pathname: '/uploads/**' },
      { pathname: '/api/courses/**' },
      /** Public folder assets (tenant logos, marketing images, etc.) */
      { pathname: '/**' },
    ],
    remotePatterns: [
      { protocol: 'https', hostname: 'e.anmka.com', pathname: '/**' },
      { protocol: 'http', hostname: 'e.anmka.com', pathname: '/**' },
      { protocol: 'https', hostname: '*.e.anmka.com', pathname: '/**' },
      { protocol: 'https', hostname: 'saddamelsentihi.com', pathname: '/**' },
      { protocol: 'https', hostname: 'www.saddamelsentihi.com', pathname: '/**' },
      { protocol: 'https', hostname: 'images.unsplash.com', pathname: '/**' },
      // WordPress.com Photon (i0.wp.com, i1.wp.com, …) — common for Jetpack / embedded WP image URLs
      { protocol: 'https', hostname: '*.wp.com', pathname: '/**' },
    ],
  },
  experimental: {
    // Existing experimental config
    // No turbopack needed here
    cpus: 2,
    optimizeCss: true,
    optimizePackageImports: [
      'lucide-react',
      'framer-motion',
      'recharts',
      'date-fns',
      '@radix-ui/react-accordion',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-popover',
      '@radix-ui/react-select',
      '@radix-ui/react-tabs',
      '@radix-ui/react-tooltip',
    ],
  },
  // top-level turbopack removed
compress: true,
  webpack: (config, { webpack: webpackLib, isServer, dev }) => {
    if (!isServer && !dev) {
      config.plugins.push(
        new webpackLib.NormalModuleReplacementPlugin(
          /[\\/]polyfills[\\/]polyfill-module/,
          path.join(__dirname, "lib/empty-polyfill.js"),
        ),
      )
    }
    return config
  },
  async rewrites() {
    const backendUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, '') || 'http://localhost:5001'
    return [
      {
        source: '/uploads/:path*',
        destination: `${backendUrl}/uploads/:path*`,
      },
    ]
  },
}

export default nextConfig
