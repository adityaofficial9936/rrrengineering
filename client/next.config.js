module.exports = {
  outputFileTracingRoot: require("path").resolve(__dirname, ".."),
  devIndicators: false,
  experimental: { cpus: 3 },
  async rewrites() {
    const portal = "https://rrrengineering.onrender.com/admin";
    return [
      {
        source: "/admin",
        destination: `${portal}/index.html`,
      },
      {
        source: "/admin/:path+",
        destination: `${portal}/:path+`,
      },
    ];
  },
};
