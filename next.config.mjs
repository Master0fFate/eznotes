/** @type {import('next').NextConfig} */
const nextConfig = {
  // Only UI routes are exported. POST handlers require the Node runtime.
  ...(process.env.NEXT_PUBLIC_STATIC_EXPORT === "1" && { output: "export", pageExtensions: ["tsx"] }),
  images: { unoptimized: true },
  devIndicators: false,
};

export default nextConfig;
