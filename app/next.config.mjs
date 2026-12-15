const { CODESPACE_NAME, GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN } = process.env;
const previewHost = CODESPACE_NAME && GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN
  ? `${CODESPACE_NAME}-3000.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}`
  : null;

const nextConfig = {
  agentRules: false,
  experimental: {
    agentFeedback: false,
    agentUpgrade: false,
  },
  reactStrictMode: true,
  devIndicators: false,
  allowedDevOrigins: ['127.0.0.1', ...(previewHost ? [previewHost] : [])],
  transpilePackages: ['@repo/ui'],
  serverExternalPackages: ['@github/copilot-sdk'],
};

export default nextConfig;
