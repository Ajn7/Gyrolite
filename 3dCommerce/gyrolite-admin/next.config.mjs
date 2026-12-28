export default function nextConfig(phase) {
  return {
    distDir: phase === "phase-development-server" ? ".next-dev" : ".next",
    transpilePackages: ["@gyrolite/contracts"],
  };
}
