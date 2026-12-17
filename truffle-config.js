let testProvider;
module.exports = {
  networks: {
    development: { host: process.env.RPC_HOST || "127.0.0.1", port: 8545, network_id: 1337 },
    test: {
      provider: () => testProvider ??= require("ganache").provider({ logging: { quiet: true } }),
      network_id: "*"
    }
  },
  compilers: {
    solc: { version: require.resolve("solc/soljson.js"), settings: { evmVersion: "shanghai" } }
  }
};
