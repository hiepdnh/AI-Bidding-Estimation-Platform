/** @type {import('next').NextConfig} */
const nextConfig = {
  // pdf-parse (ESM-native, pulls in pdfjs-dist) breaks when webpack tries to bundle it into the
  // Server Actions ("action-browser") layer — load it via native require/import at runtime instead.
  experimental: {
    serverComponentsExternalPackages: ['pdf-parse'],
  },
};

export default nextConfig;
