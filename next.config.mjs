/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  distDir: process.env.NEXT_DIST_DIR || '.next',
  typedRoutes: false,
  // Send the metadata inside <head> with the first bytes. When it streams, Next
  // moves the icon out of <body> and can break hydration on dynamic pages.
  htmlLimitedBots: /.*/,
  async rewrites() {
    return [
      { source: '/defensa', destination: '/defensa/index.html' },
      { source: '/defensa/liviana', destination: '/defensa/liviana.html' },
      { source: '/defensa-estudio', destination: '/defensa/estudio.html' },
      { source: '/por-dentro', destination: '/por-dentro/index.html' },
    ];
  },
  // Addresses that came with the submitted version and are still written in links and notes.
  async redirects() {
    return [
      { source: '/defensa.pdf', destination: '/defensa/Umbra-presentacion.pdf', permanent: false },
      { source: '/defensa.html', destination: '/defensa', permanent: false },
      { source: '/defensa-recorrido.mp4', destination: '/defensa/material/demo.mp4', permanent: false },
    ];
  },
  async headers() {
    return ['/defensa', '/defensa/:path*', '/defensa-estudio', '/por-dentro', '/por-dentro/:path*'].map(source => ({
      source,
      headers: [
        { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
        { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
      ],
    }));
  },
};

export default nextConfig;
