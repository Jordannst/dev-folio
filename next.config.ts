import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  devIndicators: false,
  experimental: {
    globalNotFound: true,
    // A prefetched page stays usable for 6 hours, like the home page data, instead of 5 minutes. After those
    // 5 minutes a click had to wait for a new copy, which queued behind the video chunks of the hovered card.
    staleTimes: { static: 21600 },
  },
};

export default nextConfig;
