module.exports = {
  outputFileTracingRoot: require("path").resolve(__dirname, ".."),
  devIndicators: false,
  experimental: { cpus: 3 },
  async redirects() {
    return [
      {
        source: "/admin",
        destination: "https://rrrengineering.onrender.com/admin/",
        permanent: false,
      },
    ];
  },
};
