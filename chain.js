const ganache = require("ganache");

// Programmatic startup keeps Ganache's generated keys out of CLI output.
const server = ganache.server({
  // Repeat only the simulator's test accounts so the faucet survives restarts.
  wallet: { deterministic: true },
  chain: { chainId: 1337, networkId: 1337, hardfork: "shanghai" },
  database: { dbPath: process.env.CHAIN_DB },
  logging: { quiet: true }
});
server.listen(8545, process.env.CHAIN_HOST || "127.0.0.1")
  .then(() => console.log("Ganache ready on 8545"));
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => server.close().then(() => process.exit(0)));
}
