/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  distDir: process.env.NEXT_DIST_DIR || '.next',
  typedRoutes: false,
  async rewrites() {
    return [{ source: '/defensa', destination: '/defensa.html' }];
  },
  async headers() {
    return ['/defensa', '/defensa.html', '/defensa.pdf', '/defensa-recorrido.mp4'].map(source => ({
      source,
      headers: [
        { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
        { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
      ],
    }));
  },
};

export default nextConfig;
