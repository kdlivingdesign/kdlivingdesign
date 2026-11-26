/** @type {import('next').NextConfig} */
const config = {
  trailingSlash: true,
  distDir: process.env.KD_NEXT_DIST || ".next",
  devIndicators: false,
  agentRules: false,
  experimental: { globalNotFound: true },
};

export default config;
