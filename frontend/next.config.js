/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  async rewrites() {
    const rewrites = [
      {
        source: "/storage/uploads/:path*",
        destination: "/uploads/:path*",
      },
      {
        source: "/storage/gradcam/:path*",
        destination: "/gradcam/:path*",
      },
      {
        source: "/storage/demo_images/:path*",
        destination: "/demo_images/:path*",
      },
    ];

    if (process.env.NEXT_PUBLIC_API_URL) {
      rewrites.push(
        {
          source: "/api/:path*",
          destination: `${process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, "")}/api/:path*`,
        },
        {
          source: "/storage/:path*",
          destination: `${process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, "")}/storage/:path*`,
        }
      );
    }

    return rewrites;
  },
};

module.exports = nextConfig;
